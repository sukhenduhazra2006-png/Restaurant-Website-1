import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  BotanicalLeafIcon,
  HeadingLockup,
  HeroBottomNotch,
  ResilientImage,
} from './components/BotanicalOrnaments';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import {
  ReservationModal,
  StoreModal,
  StoryModal,
} from './components/Modals';
import { ParallaxBanner } from './components/ParallaxBanner';
import {
  CulinarySection,
  MenuSection,
  StorySection,
  TestimonialsSection,
} from './components/SplitSections';
import {
  LOCALIZED_COPY,
  ROSA_IMAGES,
  type LanguageCode,
} from './data/rosaContent';
import {
  ClaimOfferPage,
  type ClaimTransitionState,
} from './components/ClaimOfferPage';
import {
  MenuPage,
  type MenuTransitionState,
  type MenuViewMode,
} from './components/MenuPage';
import {
  type AppRouteView,
  formatInr,
  pathForRoute,
  resolveBackTarget,
  resolveRouteFromPath,
  updateDishQuantity,
} from './utils/menuLogic';
import {
  computeHero3DDepth,
  computeScrollState,
  type ScrollSectionSnapshot,
} from './utils/rosaLogic';
import { smoothScrollToY } from './utils/smoothScroll';
import { useSectionToggleScroll } from './utils/useSectionToggleScroll';

const MENU_ORDER_STORAGE_KEY = 'rosa-menu-order-v1';

function readStoredMenuOrder(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MENU_ORDER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        clean[key] = Math.floor(value);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

const TOGGLE_SECTION_SELECTORS = [
  '#hero',
  '#story',
  '#blend',
  '#reservations',
  '#menu',
  '#testimonials',
  '#footer',
] as const;

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>('EN');
  const [scrollState, setScrollState] = useState<ScrollSectionSnapshot>({
    id: 'hero-story',
    dotIndex: 0,
    tone: 'light-dots',
    scrolledHeader: false,
  });

  const initialRoute: AppRouteView =
    typeof window !== 'undefined' ? resolveRouteFromPath(window.location.pathname) : 'home';

  const [menuMounted, setMenuMounted] = useState(
    () => initialRoute === 'menu' || initialRoute === 'menu-order'
  );
  const [menuTransitionState, setMenuTransitionState] =
    useState<MenuTransitionState>(() =>
      initialRoute === 'menu' || initialRoute === 'menu-order' ? 'entered' : 'entering'
    );
  const [menuViewMode, setMenuViewMode] = useState<MenuViewMode>(() =>
    initialRoute === 'menu-order' ? 'order' : 'browse'
  );
  const [dishDetailOpenId, setDishDetailOpenId] = useState<string | null>(null);
  const [menuOrderQuantities, setMenuOrderQuantities] = useState<Record<string, number>>(
    readStoredMenuOrder
  );
  const [reservationOpen, setReservationOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [ctaInHeader, setCtaInHeader] = useState(false);
  const [claimMounted, setClaimMounted] = useState(() => initialRoute === 'claim');
  const [claimTransitionState, setClaimTransitionState] =
    useState<ClaimTransitionState>(() =>
      initialRoute === 'claim' ? 'entered' : 'entering'
    );

  const [latestReservation, setLatestReservation] = useState<string | null>(null);
  const [storeQuantities, setStoreQuantities] = useState<Record<string, number>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const heroSectionRef = useRef<HTMLElement>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);
  const heroScrimRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const heroCtaSentinelRef = useRef<HTMLDivElement>(null);
  const heroClaimBtnRef = useRef<HTMLButtonElement>(null);
  const lastClaimTriggerRef = useRef<HTMLElement | null>(null);
  const claimCloseTimerRef = useRef<number | null>(null);
  const lastMenuTriggerRef = useRef<HTMLElement | null>(null);
  const menuCloseTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const historyDepthRef = useRef<number>(0);
  const previousRouteRef = useRef<AppRouteView | null>(null);
  const routeStateRef = useRef<{
    claimMounted: boolean;
    menuMounted: boolean;
    menuViewMode: MenuViewMode;
    dishDetailOpenId: string | null;
  }>({
    claimMounted: initialRoute === 'claim',
    menuMounted: initialRoute === 'menu' || initialRoute === 'menu-order',
    menuViewMode: initialRoute === 'menu-order' ? 'order' : 'browse',
    dishDetailOpenId: null,
  });

  routeStateRef.current = {
    claimMounted,
    menuMounted,
    menuViewMode,
    dishDetailOpenId,
  };

  const getCurrentRouteView = (): AppRouteView => {
    const s = routeStateRef.current;
    if (s.claimMounted) return 'claim';
    if (s.menuMounted) return s.menuViewMode === 'order' ? 'menu-order' : 'menu';
    return 'home';
  };

  const copy = LOCALIZED_COPY[language];
  const storeItemCount = Object.values(storeQuantities).reduce((sum, n) => sum + n, 0);

  useSectionToggleScroll({
    sectionSelectors: TOGGLE_SECTION_SELECTORS,
    disabled: claimMounted || menuMounted || reservationOpen || storyOpen || storeOpen,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 5200);
  };

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const bandNodes = Array.from(
      document.querySelectorAll<HTMLElement>('[data-band-dark]')
    );
    let rafId = 0;
    let ticking = false;

    const handleScrollAndResize = () => {
      // Batch ALL DOM reads first to eliminate forced synchronous layout thrashing
      const scrollY = window.scrollY;
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;

      const heroEl = heroSectionRef.current;
      const heroBgEl = heroBgRef.current;
      const heroTextEl = heroContentRef.current;
      const heroHeight = heroEl ? heroEl.offsetHeight || viewportHeight : viewportHeight;

      const bands = bandNodes.map((node) => {
        const rect = node.getBoundingClientRect();
        const idAttr = node.id;
        let group: ScrollSectionSnapshot['id'] = 'hero-story';
        let dotIndex: 0 | 1 | 2 = 0;

        if (idAttr === 'blend' || idAttr === 'reservations' || idAttr === 'pantry') {
          group = 'blend-culinary';
          dotIndex = 1;
        } else if (idAttr === 'menu' || idAttr === 'testimonials' || node.tagName === 'FOOTER') {
          group = 'menu-testimonials';
          dotIndex = 2;
        }

        return {
          id: group,
          dotIndex,
          top: rect.top,
          bottom: rect.bottom,
          isDark: node.getAttribute('data-band-dark') === 'true',
        };
      });

      // Perform compositor-only DOM style writes after all layout reads
      if (heroEl && heroBgEl && heroTextEl) {
        const heroDepth = computeHero3DDepth({
          scrollY,
          heroHeight,
          viewportWidth,
          reducedMotion: mediaQuery.matches,
        });

        heroBgEl.style.transform = `perspective(1200px) translate3d(0, ${heroDepth.bgY}px, 0) scale3d(${heroDepth.bgScale}, ${heroDepth.bgScale}, 1) rotateX(${heroDepth.bgRotateX}deg)`;
        heroTextEl.style.transform = `perspective(1200px) translate3d(0, ${heroDepth.fgY}px, 0) scale3d(${heroDepth.fgScale}, ${heroDepth.fgScale}, 1) rotateX(${heroDepth.fgRotateX}deg)`;
        heroTextEl.style.opacity = String(heroDepth.fgOpacity);

        if (heroScrimRef.current) {
          heroScrimRef.current.style.opacity = String(heroDepth.scrimOpacity);
        }
      }

      const nextState = computeScrollState({
        scrollY,
        viewportHeight,
        bands,
      });

      setScrollState((prev) => {
        if (
          prev.id === nextState.id &&
          prev.dotIndex === nextState.dotIndex &&
          prev.tone === nextState.tone &&
          prev.scrolledHeader === nextState.scrolledHeader
        ) {
          return prev;
        }
        return nextState;
      });
    };

    const scheduleFrame = () => {
      if (!ticking) {
        ticking = true;
        rafId = requestAnimationFrame(() => {
          ticking = false;
          handleScrollAndResize();
        });
      }
    };

    handleScrollAndResize();
    window.addEventListener('scroll', scheduleFrame, { passive: true });
    window.addEventListener('resize', scheduleFrame, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleFrame);
      window.removeEventListener('resize', scheduleFrame);
    };
  }, []);

  // Observe Hero CTA sentinel for smooth scroll-handoff to sticky header
  useEffect(() => {
    const sentinel = heroCtaSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const passedAbove = !entry.isIntersecting && entry.boundingClientRect.top < 84;
        setCtaInHeader(passedAbove);
      },
      {
        root: null,
        rootMargin: '-76px 0px 0px 0px',
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Lock background scroll while dedicated /claim or /menu page is mounted
  useEffect(() => {
    if (claimMounted || menuMounted) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [claimMounted, menuMounted]);

  // Persist selected menu dish order quantities locally
  useEffect(() => {
    try {
      window.localStorage.setItem(
        MENU_ORDER_STORAGE_KEY,
        JSON.stringify(menuOrderQuantities)
      );
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, [menuOrderQuantities]);

  useEffect(() => {
    return () => {
      if (claimCloseTimerRef.current) window.clearTimeout(claimCloseTimerRef.current);
      if (menuCloseTimerRef.current) window.clearTimeout(menuCloseTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const restoreTriggerFocus = () => {
    window.setTimeout(() => {
      const trigger = lastClaimTriggerRef.current;
      if (
        trigger &&
        trigger.isConnected &&
        trigger.getAttribute('aria-hidden') !== 'true'
      ) {
        trigger.focus();
        return;
      }
      if (heroClaimBtnRef.current && heroClaimBtnRef.current.getAttribute('aria-hidden') !== 'true') {
        heroClaimBtnRef.current.focus();
        return;
      }
      const headerDesktop = document.querySelector<HTMLElement>(
        '[data-claim-header-cta="desktop"]'
      );
      if (headerDesktop && headerDesktop.getAttribute('aria-hidden') !== 'true' && headerDesktop.offsetParent !== null) {
        headerDesktop.focus();
        return;
      }
      const headerMobile = document.querySelector<HTMLElement>(
        '[data-claim-header-cta="mobile"]'
      );
      if (headerMobile && headerMobile.getAttribute('aria-hidden') !== 'true') {
        headerMobile.focus();
      }
    }, 20);
  };

  const restoreMenuTriggerFocus = () => {
    window.setTimeout(() => {
      const trigger = lastMenuTriggerRef.current;
      if (
        trigger &&
        trigger.isConnected &&
        trigger.getAttribute('aria-hidden') !== 'true'
      ) {
        trigger.focus({ preventScroll: true });
      }
    }, 20);
  };

  // Seed initial structured history state so Back/Forward stays synchronized even on deep links
  useEffect(() => {
    const existing = window.history.state as
      | { view?: AppRouteView; dishId?: string | null; depth?: number; previousRoute?: AppRouteView | null }
      | null;
    if (existing && typeof existing.depth === 'number') {
      historyDepthRef.current = existing.depth;
      previousRouteRef.current = existing.previousRoute ?? null;
      if (typeof existing.dishId === 'string') {
        setDishDetailOpenId(existing.dishId);
      }
      return;
    }
    const route = resolveRouteFromPath(window.location.pathname);
    window.history.replaceState(
      { view: route, dishId: null, depth: 0, previousRoute: null },
      '',
      `${window.location.pathname}${window.location.search}${window.location.hash}`
    );
    historyDepthRef.current = 0;
  }, []);

  const pushRouteHistory = (
    view: AppRouteView,
    dishId: string | null = null,
    previousRoute: AppRouteView | null = previousRouteRef.current
  ) => {
    const nextDepth = historyDepthRef.current + 1;
    historyDepthRef.current = nextDepth;
    window.history.pushState(
      { view, dishId, depth: nextDepth, previousRoute },
      '',
      pathForRoute(view)
    );
  };

  const replaceRouteHistory = (
    view: AppRouteView,
    dishId: string | null = null,
    previousRoute: AppRouteView | null = null
  ) => {
    window.history.replaceState(
      { view, dishId, depth: historyDepthRef.current, previousRoute },
      '',
      pathForRoute(view)
    );
  };

  const animateClaimIn = () => {
    if (claimCloseTimerRef.current) {
      window.clearTimeout(claimCloseTimerRef.current);
      claimCloseTimerRef.current = null;
    }
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    setClaimMounted(true);
    if (prefersReducedMotion) {
      setClaimTransitionState('entered');
      return;
    }
    setClaimTransitionState('entering');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setClaimTransitionState('entered');
      });
    });
  };

  const animateClaimOut = () => {
    if (claimCloseTimerRef.current) {
      window.clearTimeout(claimCloseTimerRef.current);
      claimCloseTimerRef.current = null;
    }
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) {
      setClaimMounted(false);
      setClaimTransitionState('entering');
      restoreTriggerFocus();
      return;
    }
    setClaimTransitionState('exiting');
    claimCloseTimerRef.current = window.setTimeout(() => {
      setClaimMounted(false);
      setClaimTransitionState('entering');
      claimCloseTimerRef.current = null;
      restoreTriggerFocus();
    }, 305);
  };

  const animateMenuIn = () => {
    if (menuCloseTimerRef.current) {
      window.clearTimeout(menuCloseTimerRef.current);
      menuCloseTimerRef.current = null;
    }
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    setMenuMounted(true);
    if (prefersReducedMotion) {
      setMenuTransitionState('entered');
      return;
    }
    setMenuTransitionState('entering');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setMenuTransitionState('entered');
      });
    });
  };

  const animateMenuOut = () => {
    if (menuCloseTimerRef.current) {
      window.clearTimeout(menuCloseTimerRef.current);
      menuCloseTimerRef.current = null;
    }
    setDishDetailOpenId(null);
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) {
      setMenuMounted(false);
      setMenuTransitionState('entering');
      restoreMenuTriggerFocus();
      return;
    }
    setMenuTransitionState('exiting');
    menuCloseTimerRef.current = window.setTimeout(() => {
      setMenuMounted(false);
      setMenuTransitionState('entering');
      menuCloseTimerRef.current = null;
      restoreMenuTriggerFocus();
    }, 345);
  };

  const openClaimPage = (triggerEl: HTMLElement | null) => {
    lastClaimTriggerRef.current =
      triggerEl ?? (document.activeElement as HTMLElement | null);

    const currentRoute = getCurrentRouteView();
    if (currentRoute !== 'claim') {
      previousRouteRef.current = currentRoute;
      pushRouteHistory('claim', null, currentRoute);
    }

    if (routeStateRef.current.menuMounted) {
      setDishDetailOpenId(null);
      setMenuMounted(false);
      setMenuTransitionState('entering');
    }

    animateClaimIn();
  };

  const openMenuPage = (
    triggerEl?: HTMLElement | null,
    targetView: MenuViewMode = 'browse'
  ) => {
    lastMenuTriggerRef.current =
      triggerEl ?? (document.activeElement as HTMLElement | null);

    const targetRoute: AppRouteView = targetView === 'order' ? 'menu-order' : 'menu';
    const currentRoute = getCurrentRouteView();

    if (routeStateRef.current.claimMounted) {
      setClaimMounted(false);
      setClaimTransitionState('entering');
    }

    setDishDetailOpenId(null);
    setMenuViewMode(targetView);

    if (currentRoute !== targetRoute) {
      previousRouteRef.current = currentRoute === 'claim' ? previousRouteRef.current : currentRoute;
      pushRouteHistory(targetRoute, null, previousRouteRef.current);
    }

    animateMenuIn();
  };

  const handleChangeMenuView = (nextView: MenuViewMode) => {
    if (nextView === routeStateRef.current.menuViewMode) return;
    const state = window.history.state as
      | { view?: AppRouteView; dishId?: string | null; depth?: number }
      | null;

    setDishDetailOpenId(null);
    setMenuViewMode(nextView);

    if (nextView === 'order') {
      pushRouteHistory('menu-order', null, previousRouteRef.current);
      return;
    }

    // Pop cleanly back to /menu when returning from /menu/order history entry
    if (
      state?.view === 'menu-order' &&
      !state?.dishId &&
      typeof state.depth === 'number' &&
      state.depth > 0
    ) {
      window.history.back();
      return;
    }

    replaceRouteHistory('menu', null, previousRouteRef.current);
  };

  const handleOpenDishDetail = (dishId: string) => {
    if (!routeStateRef.current.menuMounted) return;
    const currentRoute: AppRouteView =
      routeStateRef.current.menuViewMode === 'order' ? 'menu-order' : 'menu';
    setDishDetailOpenId(dishId);
    pushRouteHistory(currentRoute, dishId, previousRouteRef.current);
  };

  const handleCloseDishDetail = () => {
    const state = window.history.state as
      | { view?: AppRouteView; dishId?: string | null; depth?: number }
      | null;
    if (state?.dishId && typeof state.depth === 'number' && state.depth > 0) {
      window.history.back();
      return;
    }
    setDishDetailOpenId(null);
  };

  const handleUnifiedBack = () => {
    const state = window.history.state as
      | { view?: AppRouteView; dishId?: string | null; depth?: number; previousRoute?: AppRouteView | null }
      | null;
    const currentRoute = getCurrentRouteView();
    const target = resolveBackTarget({
      route: currentRoute,
      dishDetailOpen: Boolean(routeStateRef.current.dishDetailOpenId),
      previousRoute: state?.previousRoute ?? previousRouteRef.current,
    });

    if (target === 'close-dish') {
      handleCloseDishDetail();
      return;
    }

    if (state && typeof state.depth === 'number' && state.depth > 0) {
      window.history.back();
      return;
    }

    // Direct deep-link fallback: step cleanly to logical parent route
    if (target === 'menu') {
      setDishDetailOpenId(null);
      setMenuViewMode('browse');
      setMenuMounted(true);
      setMenuTransitionState('entered');
      replaceRouteHistory('menu', null, null);
      return;
    }

    if (target === 'menu-order') {
      setDishDetailOpenId(null);
      setMenuViewMode('order');
      setMenuMounted(true);
      setMenuTransitionState('entered');
      replaceRouteHistory('menu-order', null, null);
      return;
    }

    replaceRouteHistory('home', null, null);
    if (routeStateRef.current.claimMounted) animateClaimOut();
    if (routeStateRef.current.menuMounted) animateMenuOut();
  };

  const handleCloseMenuToHome = () => {
    setDishDetailOpenId(null);
    if (window.location.pathname !== '/') {
      const nextDepth = historyDepthRef.current + 1;
      historyDepthRef.current = nextDepth;
      window.history.pushState({ view: 'home', dishId: null, depth: nextDepth, previousRoute: null }, '', '/');
    }
    animateMenuOut();
  };

  // Sync browser Back/Forward navigation across /, /claim, /menu, /menu/order, and dish drawer
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const nextRoute = resolveRouteFromPath(window.location.pathname);
      const state = (event.state ?? null) as
        | { view?: AppRouteView; dishId?: string | null; depth?: number; previousRoute?: AppRouteView | null }
        | null;

      historyDepthRef.current = typeof state?.depth === 'number' ? state.depth : 0;
      if (state && 'previousRoute' in state) {
        previousRouteRef.current = state.previousRoute ?? null;
      }

      const nextDishId = typeof state?.dishId === 'string' ? state.dishId : null;
      setDishDetailOpenId(nextDishId);

      if (nextRoute === 'claim') {
        if (routeStateRef.current.menuMounted) {
          setMenuMounted(false);
          setMenuTransitionState('entering');
        }
        animateClaimIn();
        return;
      }

      if (nextRoute === 'menu' || nextRoute === 'menu-order') {
        if (routeStateRef.current.claimMounted) {
          setClaimMounted(false);
          setClaimTransitionState('entering');
        }
        setMenuViewMode(nextRoute === 'menu-order' ? 'order' : 'browse');
        if (!routeStateRef.current.menuMounted) {
          animateMenuIn();
        }
        return;
      }

      if (routeStateRef.current.claimMounted) animateClaimOut();
      if (routeStateRef.current.menuMounted) animateMenuOut();
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  });

  const handleUpdateMenuOrderQty = (dishId: string, delta: number) => {
    setMenuOrderQuantities((prev) => updateDishQuantity(prev, dishId, delta));
  };

  const handleClearMenuOrder = () => {
    setMenuOrderQuantities({});
  };

  const handleUpdateStoreQty = (id: string, delta: number) => {
    setStoreQuantities((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      return { ...prev, [id]: next };
    });
  };

  const handleScrollToStory = () => {
    const story = document.getElementById('story');
    if (story) {
      const targetY = Math.max(0, window.scrollY + story.getBoundingClientRect().top);
      smoothScrollToY(targetY);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#555555] relative">
      <div aria-hidden={claimMounted || menuMounted}>
        <Header
          scrolled={scrollState.scrolledHeader}
          showClaimCta={ctaInHeader}
          language={language}
          copy={copy}
          onLanguageChange={setLanguage}
          onOpenReservations={() => setReservationOpen(true)}
          onOpenFullMenu={() => openMenuPage()}
          onOpenStore={() => setStoreOpen(true)}
          onOpenClaim={openClaimPage}
          storeItemCount={storeItemCount}
        />

      <main>
        {/* 1. HERO SECTION */}
        <section
          id="hero"
          ref={heroSectionRef}
          data-band-dark="true"
          className="relative h-screen min-h-[640px] w-full overflow-hidden flex items-center justify-center bg-[#1A1A1A]"
          style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}
        >
          {/* Full-bleed Hero Background with oversized vertical bleed + scroll 3D depth */}
          <div
            ref={heroBgRef}
            className="absolute -top-[34%] -bottom-[14%] -inset-x-[5%] will-change-transform pointer-events-none origin-center"
          >
            <div className="w-full h-full anim-hero-bg">
              <ResilientImage
                src={ROSA_IMAGES.hero}
                alt="Moody candlelit evening dining table at rosa Kolkata"
                priority
                className="w-full h-full"
              />
            </div>
          </div>

          {/* Radial vignette + linear scrim */}
          <div
            ref={heroScrimRef}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
          >
            <div
              className="anim-hero-scrim absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at center, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.72) 100%), linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.38) 50%, rgba(0,0,0,0.64) 100%)',
              }}
            />
          </div>

          {/* Centered Editorial Lockup */}
          <div
            ref={heroContentRef}
            style={{ textShadow: '0 2px 12px rgba(0, 0, 0, 0.55)' }}
            className="relative z-10 px-6 text-center max-w-3xl mx-auto flex flex-col items-center will-change-transform origin-center"
          >
            <div className="anim-leaf-enter text-[#C59D5F] mb-3">
              <BotanicalLeafIcon className="w-7 h-7" />
            </div>

            <span className="anim-script-enter font-script text-[2.6rem] sm:text-[3.4rem] md:text-[3.8rem] text-[#C59D5F] leading-none select-none">
              {copy.heroScript}
            </span>

            <h1 className="anim-headline-enter font-display font-extrabold uppercase text-white text-[clamp(2.8rem,6vw,4.5rem)] leading-[1.02] tracking-[0.06em] -mt-2 sm:-mt-3">
              {copy.heroHeadline}
            </h1>

            <p className="anim-subtitle-enter mt-4 text-[13px] sm:text-[15px] font-normal tracking-[0.16em] uppercase text-[#F0ECE4] max-w-xl">
              {copy.heroSubtitle}
            </p>

            {/* Hairline-flanked year badge */}
            <div className="mt-6 flex items-center justify-center gap-3.5 text-[#F0ECE4]">
              <span className="anim-hairline-enter w-[40px] h-px bg-[#C59D5F]/80 inline-block" />
              <span className="anim-subtitle-enter font-display text-[13px] tracking-[0.26em] tabular-nums">
                &bull; 2014 &bull;
              </span>
              <span className="anim-hairline-enter w-[40px] h-px bg-[#C59D5F]/80 inline-block" />
            </div>

            {/* Hero Primary CTA with reserved slot (CLS = 0) and IntersectionObserver handoff */}
            <div
              ref={heroCtaSentinelRef}
              className="mt-7 h-[48px] flex items-center justify-center"
            >
              <div className="anim-subtitle-enter">
                <button
                  ref={heroClaimBtnRef}
                  type="button"
                  data-claim-hero-cta="true"
                  onClick={(e) => openClaimPage(e.currentTarget)}
                  aria-hidden={ctaInHeader}
                  tabIndex={ctaInHeader ? -1 : 0}
                  className={`group relative overflow-hidden rosa-hero-luxury-cta inline-flex items-center justify-center gap-3 h-[48px] px-8 text-[12px] font-semibold uppercase tracking-[0.2em] whitespace-nowrap shrink-0 ${
                    ctaInHeader
                      ? 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
                      : 'opacity-100 scale-100 translate-y-0 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] pointer-events-auto'
                  }`}
                >
                  {/* Inner architectural hairline inset border */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[3px] border border-[#1A1A1A]/24 transition-colors duration-300 group-hover:border-[#1A1A1A]/42"
                  />
                  {/* Corner chamfer highlights */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[3px] left-[3px] w-2 h-2 border-t border-l border-[#FFF8E4]/70"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-[3px] right-[3px] w-2 h-2 border-b border-r border-[#FFF8E4]/70"
                  />
                  {/* GPU-composited satin metallic light sweep on hover */}
                  <span
                    aria-hidden="true"
                    className="rosa-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/48 to-transparent opacity-85"
                  />
                  {/* Left rotated champagne facet */}
                  <span
                    aria-hidden="true"
                    className="relative z-10 w-1.5 h-1.5 rotate-45 border border-[#161412]/55 bg-[#FFF8E4]/80 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-[135deg]"
                  />
                  <span className="relative z-10">Claim 20% Off</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="relative z-10 w-3.5 h-3.5 text-[#161412] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                  />
                </button>
              </div>
            </div>
          </div>

          <HeroBottomNotch onScrollDown={handleScrollToStory} />
        </section>

        {/* 2. DISCOVER OUR STORY */}
        <StorySection copy={copy} onLearnMore={() => setStoryOpen(true)} />

        {/* 3. THE PERFECT BLEND PARALLAX BANNER */}
        <ParallaxBanner
          id="blend"
          imageSrc={ROSA_IMAGES.blendBanner}
          imageAlt="Artisanal dark chocolate crinkle cookies dusted with powdered sugar"
          minHeightClass="min-h-[460px]"
          speed={0.46}
        >
          <HeadingLockup
            script={copy.blendScript}
            title={copy.blendTitle}
            tone="light"
          />
        </ParallaxBanner>

        {/* 4. CULINARY DELIGHTFUL */}
        <CulinarySection
          copy={copy}
          onOpenReservation={() => setReservationOpen(true)}
          latestReservation={latestReservation}
        />

        {/* 5. KITCHEN / PANTRY PARALLAX BANNER */}
        <ParallaxBanner
          id="pantry"
          imageSrc={ROSA_IMAGES.pantryBanner}
          imageAlt="Freshly baked rustic artisan baguettes in the rosa pantry"
          minHeightClass="min-h-[420px]"
          speed={0.44}
        />

        {/* 6. CHECK OUT OUR MENUS */}
        <MenuSection copy={copy} onOpenFullMenu={() => openMenuPage()} />

        {/* 7. GUEST TESTIMONIALS */}
        <TestimonialsSection />
      </main>

      {/* 8. FOOTER */}
      <Footer
        onOpenReservations={() => setReservationOpen(true)}
        onNewsletterSuccess={showToast}
      />
      </div>

      {/* DEDICATED /claim PAGE */}
      <ClaimOfferPage
        mounted={claimMounted}
        transitionState={claimTransitionState}
        onClose={handleUnifiedBack}
      />

      {/* DEDICATED /menu & /menu/order PAGE */}
      <MenuPage
        mounted={menuMounted}
        transitionState={menuTransitionState}
        viewMode={menuViewMode}
        quantities={menuOrderQuantities}
        dishDetailOpenId={dishDetailOpenId}
        onChangeView={handleChangeMenuView}
        onOpenDishDetail={handleOpenDishDetail}
        onCloseDishDetail={handleCloseDishDetail}
        onUpdateQty={handleUpdateMenuOrderQty}
        onClearOrder={handleClearMenuOrder}
        onBack={handleUnifiedBack}
        onCloseToHome={handleCloseMenuToHome}
        onOpenReservation={() => {
          handleCloseMenuToHome();
          setReservationOpen(true);
        }}
        onOrderConfirmed={showToast}
      />

      {/* INTERACTIVE MODALS */}

      <ReservationModal
        open={reservationOpen}
        onClose={() => setReservationOpen(false)}
        onSuccess={(summary) => {
          setLatestReservation(summary);
          showToast(summary);
        }}
      />

      <StoryModal open={storyOpen} onClose={() => setStoryOpen(false)} />

      <StoreModal
        open={storeOpen}
        onClose={() => setStoreOpen(false)}
        quantities={storeQuantities}
        onUpdateQty={handleUpdateStoreQty}
        onCheckout={(totalInr, count) => {
          showToast(
            `Pantry pickup reserved (${count} ${count === 1 ? 'item' : 'items'} · ${formatInr(totalInr)}). Ready at 18 Park Street, Kolkata.`
          );
          setStoreQuantities({});
        }}
      />

      {/* CONFIRMATION TOAST */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg bg-[#1A1A1A] text-white border border-[#C59D5F]/60 px-5 py-3.5 shadow-2xl flex items-center justify-between gap-4 anim-modal-card"
        >
          <p className="text-[13px] leading-snug text-[#F0ECE4]">{toastMessage}</p>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-[11px] uppercase tracking-[0.16em] text-[#C59D5F] hover:text-white whitespace-nowrap shrink-0 min-h-[36px] px-2"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
