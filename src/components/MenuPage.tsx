import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  FULL_MENU_CATEGORIES,
  FULL_MENU_ITEMS,
  type FullMenuCategoryId,
  type FullMenuDish,
} from '../data/menuCatalog';
import {
  calculateOrderSummary,
  filterCatalogDishes,
  formatInr,
  getCategoryCounts,
  sortSectionDishes,
  type MenuDietaryFilter,
  type MenuPriceSort,
} from '../utils/menuLogic';
import { BotanicalDivider, ResilientImage } from './BotanicalOrnaments';
import { RippleLayer, useTactileRipples } from './TactileFeedback';

export type MenuTransitionState = 'entering' | 'entered' | 'exiting';
export type MenuViewMode = 'browse' | 'order';
type ViewStagePhase = 'idle' | 'leaving-forward' | 'leaving-back' | 'enter-forward' | 'enter-back';

interface MenuPageProps {
  mounted: boolean;
  transitionState: MenuTransitionState;
  viewMode: MenuViewMode;
  quantities: Record<string, number>;
  dishDetailOpenId: string | null;
  onChangeView: (next: MenuViewMode) => void;
  onOpenDishDetail: (dishId: string) => void;
  onCloseDishDetail: () => void;
  onUpdateQty: (dishId: string, delta: number) => void;
  onClearOrder: () => void;
  onBack: () => void;
  onCloseToHome: () => void;
  onOpenReservation: () => void;
  onOrderConfirmed: (message: string) => void;
}

function TactileButton({
  children,
  className = '',
  rippleTone = 'dark',
  onClick,
  onPointerDown,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  rippleTone?: 'gold' | 'dark';
}) {
  const { ripples, spawnRipple } = useTactileRipples();

  return (
    <button
      {...rest}
      onPointerDown={(e) => {
        spawnRipple(e);
        onPointerDown?.(e);
      }}
      onClick={onClick}
      className={`rosa-tactile-btn ${className}`}
    >
      <RippleLayer ripples={ripples} tone={rippleTone} />
      <span className="relative z-10 inline-flex items-center justify-center gap-[inherit] w-full h-full">
        {children}
      </span>
    </button>
  );
}

export function MenuPage({
  mounted,
  transitionState,
  viewMode,
  quantities,
  dishDetailOpenId,
  onChangeView,
  onOpenDishDetail,
  onCloseDishDetail,
  onUpdateQty,
  onClearOrder,
  onBack,
  onCloseToHome,
  onOpenReservation,
  onOrderConfirmed,
}: MenuPageProps) {
  const [renderedView, setRenderedView] = useState<MenuViewMode>(viewMode);
  const [viewPhase, setViewPhase] = useState<ViewStagePhase>('idle');
  const [activeCategory, setActiveCategory] = useState<FullMenuCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<MenuDietaryFilter>('all');
  const [priceSort, setPriceSort] = useState<MenuPriceSort>('default');
  const [detailQty, setDetailQty] = useState(1);
  const [tableNote, setTableNote] = useState('');
  const [lastSubmittedSummary, setLastSubmittedSummary] = useState<string | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [pricePulseTick, setPricePulseTick] = useState(0);

  // Smooth closing state for Dish Detail drawer
  const [drawerDish, setDrawerDish] = useState<FullMenuDish | null>(null);
  const [drawerClosing, setDrawerClosing] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const savedBrowseScrollRef = useRef(0);
  const hasFocusedOnMountRef = useRef(false);
  const addedTimerRef = useRef<number | null>(null);
  const viewSwitchTimerRef = useRef<number | null>(null);
  const drawerCloseTimerRef = useRef<number | null>(null);
  const prevItemCountRef = useRef(0);
  const onBackRef = useRef(onBack);
  const dishDetailOpenRef = useRef<string | null>(dishDetailOpenId);

  onBackRef.current = onBack;
  dishDetailOpenRef.current = dishDetailOpenId;

  const categoryCounts = useMemo(() => getCategoryCounts(FULL_MENU_ITEMS), []);
  const orderSummary = useMemo(
    () => calculateOrderSummary(FULL_MENU_ITEMS, quantities),
    [quantities]
  );

  // Trigger subtle price/badge pulse only when count actually changes
  useEffect(() => {
    if (prevItemCountRef.current !== orderSummary.itemCount) {
      prevItemCountRef.current = orderSummary.itemCount;
      setPricePulseTick((t) => t + 1);
    }
  }, [orderSummary.itemCount]);

  // Synchronize external dishDetailOpenId with smooth slide-in / slide-out drawer
  useEffect(() => {
    if (drawerCloseTimerRef.current) {
      window.clearTimeout(drawerCloseTimerRef.current);
      drawerCloseTimerRef.current = null;
    }

    if (dishDetailOpenId) {
      const found = FULL_MENU_ITEMS.find((d) => d.id === dishDetailOpenId) ?? null;
      if (found) {
        setDrawerDish(found);
        setDrawerClosing(false);
        setDetailQty(1);
      }
      return;
    }

    if (drawerDish) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setDrawerDish(null);
        setDrawerClosing(false);
      } else {
        setDrawerClosing(true);
        drawerCloseTimerRef.current = window.setTimeout(() => {
          setDrawerDish(null);
          setDrawerClosing(false);
          drawerCloseTimerRef.current = null;
        }, 235);
      }
    }
  }, [dishDetailOpenId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Smooth two-phase animated transition between Browse (/menu) and Card View (/menu/order)
  useEffect(() => {
    if (viewMode === renderedView) return;

    if (viewSwitchTimerRef.current) {
      window.clearTimeout(viewSwitchTimerRef.current);
      viewSwitchTimerRef.current = null;
    }

    const forward = viewMode === 'order';
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (forward && scrollContainerRef.current) {
      savedBrowseScrollRef.current = scrollContainerRef.current.scrollTop;
    }

    if (prefersReduced) {
      setRenderedView(viewMode);
      setViewPhase('idle');
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = forward ? 0 : savedBrowseScrollRef.current;
      }
      return;
    }

    setViewPhase(forward ? 'leaving-forward' : 'leaving-back');
    viewSwitchTimerRef.current = window.setTimeout(() => {
      setRenderedView(viewMode);
      setViewPhase(forward ? 'enter-forward' : 'enter-back');
      viewSwitchTimerRef.current = null;

      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = forward ? 0 : savedBrowseScrollRef.current;
      }
    }, 185);
  }, [viewMode, renderedView]);

  // One-time entrance focus with preventScroll so adding items NEVER jumps back to top
  useEffect(() => {
    if (!mounted) {
      hasFocusedOnMountRef.current = false;
      return;
    }
    if (hasFocusedOnMountRef.current) return;
    hasFocusedOnMountRef.current = true;

    const timer = window.setTimeout(() => {
      headingRef.current?.focus({ preventScroll: true });
    }, 40);

    return () => window.clearTimeout(timer);
  }, [mounted]);

  // Stable Escape listener that never touches focus or scroll position
  useEffect(() => {
    if (!mounted) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBackRef.current();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mounted]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
      if (viewSwitchTimerRef.current) window.clearTimeout(viewSwitchTimerRef.current);
      if (drawerCloseTimerRef.current) window.clearTimeout(drawerCloseTimerRef.current);
    };
  }, []);

  const filteredDishes = useMemo(
    () =>
      filterCatalogDishes(FULL_MENU_ITEMS, {
        category: activeCategory,
        query: searchQuery,
        dietaryFilter,
      }),
    [activeCategory, searchQuery, dietaryFilter]
  );

  const activeCategoryMeta = useMemo(() => {
    if (activeCategory === 'all') return FULL_MENU_CATEGORIES[0];
    return (
      FULL_MENU_CATEGORIES.find((cat) => cat.id === activeCategory) ??
      FULL_MENU_CATEGORIES[0]
    );
  }, [activeCategory]);

  const groupedSections = useMemo(() => {
    return FULL_MENU_CATEGORIES.map((category) => ({
      category,
      dishes: sortSectionDishes(
        filteredDishes.filter((dish) => dish.category === category.id),
        priceSort
      ),
    })).filter((group) => group.dishes.length > 0);
  }, [filteredDishes, priceSort]);

  if (!mounted) return null;

  const flashAdded = (dishId: string) => {
    setRecentlyAddedId(dishId);
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === dishId ? null : prev));
    }, 750);
  };

  const handleQuickAdd = (dish: FullMenuDish) => {
    onUpdateQty(dish.id, 1);
    flashAdded(dish.id);
    if (lastSubmittedSummary) setLastSubmittedSummary(null);
  };

  const handleAddFromDetail = () => {
    if (!drawerDish) return;
    onUpdateQty(drawerDish.id, detailQty);
    flashAdded(drawerDish.id);
    if (lastSubmittedSummary) setLastSubmittedSummary(null);
    onCloseDishDetail();
  };

  const handleSubmitOrderList = () => {
    if (orderSummary.itemCount === 0) return;
    const summaryText = `Order list saved (${orderSummary.itemCount} ${
      orderSummary.itemCount === 1 ? 'dish' : 'dishes'
    } · ${formatInr(orderSummary.total)} incl. 10% service).${
      tableNote.trim() ? ` Note: ${tableNote.trim()}.` : ''
    }`;
    setLastSubmittedSummary(summaryText);
    onOrderConfirmed(summaryText);
  };

  const categoryLabelById = (id: FullMenuCategoryId) =>
    FULL_MENU_CATEGORIES.find((c) => c.id === id)?.label ?? id;

  const filterKey = `${activeCategory}-${dietaryFilter}-${priceSort}-${searchQuery.trim().toLowerCase()}`;
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    dietaryFilter !== 'all' ||
    priceSort !== 'default' ||
    activeCategory !== 'all';

  const toggleDietary = (value: Exclude<MenuDietaryFilter, 'all'>) => {
    setDietaryFilter((prev) => (prev === value ? 'all' : value));
  };

  return (
    <>
      <div
        aria-hidden="true"
        data-state={transitionState}
        className="menu-page-backdrop fixed inset-0 z-40 bg-[#0D0C0A]/75 backdrop-blur-[4px] pointer-events-none"
      />

      <div
        ref={scrollContainerRef}
        data-state={transitionState}
        data-testid="full-menu-page"
        data-view={renderedView}
        role="region"
        aria-label={renderedView === 'order' ? 'Selected Dishes Order' : 'All-Day Menu'}
        className="menu-page-shell fixed inset-0 z-50 overflow-y-auto overscroll-y-contain scroll-pt-[140px] scroll-pb-28 bg-[#FAF9F6] text-[#555555]"
      >
        {/* Top Navigation Bar */}
        <header
          data-surface="dark"
          className="menu-stage-topbar sticky top-0 z-30 bg-[#1A1A1A]/96 backdrop-blur-[10px] text-[#F0ECE4] border-b border-[#C59D5F]/25"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-[64px] grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
            <div className="flex items-center justify-start">
              <TactileButton
                type="button"
                rippleTone="gold"
                onClick={onBack}
                aria-label={
                  renderedView === 'order' ? 'Back to All-Day Menu' : 'Back to home'
                }
                className="group inline-flex items-center gap-2 min-h-[44px] px-2.5 -ml-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#F0ECE4] hover:text-[#E5C98E] whitespace-nowrap shrink-0"
              >
                <ArrowLeft
                  className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:-translate-x-1"
                  aria-hidden="true"
                />
                <span>{renderedView === 'order' ? 'Menu' : 'Back'}</span>
              </TactileButton>
            </div>

            <span className="font-display font-bold lowercase text-[1.7rem] tracking-[0.06em] text-white leading-none select-none">
              rosa
            </span>

            <div className="flex items-center justify-end gap-2 sm:gap-2.5">
              <TactileButton
                type="button"
                rippleTone={viewMode === 'order' ? 'dark' : 'gold'}
                onClick={() => onChangeView(viewMode === 'order' ? 'browse' : 'order')}
                aria-label={`View selected dishes order (${orderSummary.itemCount} items)`}
                className={`inline-flex items-center gap-2 min-h-[40px] px-3 sm:px-4 text-[11px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0 border transition-colors ${
                  viewMode === 'order'
                    ? 'bg-[#C59D5F] border-[#C59D5F] text-[#1A1A1A]'
                    : 'bg-transparent border-[#C59D5F]/55 text-[#F0ECE4] hover:border-[#E5C98E] hover:text-[#E5C98E]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Order</span>
                <span key={pricePulseTick} className="tabular-nums font-sans-ui menu-price-pulse">
                  ({orderSummary.itemCount})
                </span>
              </TactileButton>

              <TactileButton
                type="button"
                rippleTone="gold"
                onClick={onCloseToHome}
                aria-label="Close Full Menu"
                className="group inline-flex items-center justify-center w-10 h-10 border border-white/15 hover:border-[#C59D5F]/75 text-[#F0ECE4] hover:text-[#E5C98E] shrink-0"
              >
                <X
                  className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90"
                  aria-hidden="true"
                />
              </TactileButton>
            </div>
          </div>
        </header>

        {/* Compact Editorial Hero Header — Matches Homepage Script + Playfair Display Lockup */}
        <section
          data-surface="dark"
          className="menu-stage-hero relative overflow-hidden bg-[#1A1A1A] text-white px-5 py-8 sm:px-8 sm:py-11"
        >
          <div aria-hidden="true" className="absolute inset-0 opacity-26 pointer-events-none">
            <ResilientImage
              src={activeCategoryMeta.image}
              alt=""
              hideFallbackText
              className="w-full h-full object-cover"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(to right, rgba(26,26,26,0.94) 0%, rgba(26,26,26,0.74) 55%, rgba(26,26,26,0.88) 100%)',
            }}
          />

          <div className="relative z-10 max-w-[1280px] mx-auto flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <span className="font-script text-[2.2rem] sm:text-[2.65rem] text-[#C59D5F] leading-none block select-none">
                {renderedView === 'order' ? 'Your Table' : 'Kitchen & Bakery'}
              </span>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="font-display font-bold uppercase tracking-[0.14em] text-[1.9rem] sm:text-[2.6rem] leading-[1.08] text-white mt-0.5 sm:-mt-1.5 focus:outline-none [text-wrap:balance]"
              >
                {renderedView === 'order' ? 'SELECTED DISHES' : 'ALL-DAY MENU'}
              </h1>
              <p className="mt-2.5 text-[13.5px] sm:text-[14.5px] text-[#F0ECE4]/82 max-w-[54ch] leading-[1.7] font-normal">
                {renderedView === 'order'
                  ? 'Review your chosen dishes below. Adjust quantities to recalculate the total in Indian Rupees before you confirm.'
                  : 'Fifty dishes prepared fresh across breakfast, steel-tin tiffin, shared starters, evening mains, and house desserts.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-[11.5px] font-medium uppercase tracking-[0.12em] text-[#F0ECE4]/76 shrink-0 tabular-nums">
              <span className="whitespace-nowrap">50 Dishes</span>
              <span aria-hidden="true" className="text-[#C59D5F]">·</span>
              <span className="whitespace-nowrap">5 Sections</span>
              <span aria-hidden="true" className="text-[#C59D5F] hidden sm:inline">·</span>
              <span className="whitespace-nowrap w-full sm:w-auto">Prices in INR (₹)</span>
            </div>
          </div>
        </section>

        {/* Sticky Filter / View Switch Bar */}
        <div className="sticky top-[64px] z-20 bg-[#FAF9F6]/96 backdrop-blur-[8px] border-b border-[#E3DDD2]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 xl:gap-3 py-2.5 sm:py-3">
              {/* Primary View & Category Tabs */}
              <div
                role="tablist"
                aria-label="Menu sections"
                className="menu-tabs-scroll flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 xl:pb-0 min-w-0"
              >
                <TactileButton
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'browse' && activeCategory === 'all'}
                  onClick={() => {
                    setActiveCategory('all');
                    if (viewMode !== 'browse') onChangeView('browse');
                  }}
                  className={`min-h-[40px] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    viewMode === 'browse' && activeCategory === 'all'
                      ? 'border-[#C59D5F] text-[#262626]'
                      : 'border-transparent text-[#6E6A63] hover:text-[#262626]'
                  }`}
                >
                  All <span className="tabular-nums text-[#A88246] ml-1">({categoryCounts.all})</span>
                </TactileButton>

                {FULL_MENU_CATEGORIES.map((category) => {
                  const isActive =
                    viewMode === 'browse' && activeCategory === category.id;
                  return (
                    <TactileButton
                      key={category.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveCategory(category.id);
                        if (viewMode !== 'browse') onChangeView('browse');
                      }}
                      className={`min-h-[44px] sm:min-h-[40px] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                        isActive
                          ? 'border-[#C59D5F] text-[#262626]'
                          : 'border-transparent text-[#6E6A63] hover:text-[#262626]'
                      }`}
                    >
                      {category.label}{' '}
                      <span className="tabular-nums text-[#8C857A] ml-1">
                        ({categoryCounts[category.id]})
                      </span>
                    </TactileButton>
                  );
                })}

                <span
                  aria-hidden="true"
                  className="mx-1 h-4 w-px bg-[#D8D3CA] shrink-0"
                />

                <TactileButton
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'order'}
                  onClick={() => onChangeView('order')}
                  className={`min-h-[44px] sm:min-h-[40px] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    viewMode === 'order'
                      ? 'border-[#C59D5F] text-[#262626]'
                      : 'border-transparent text-[#A88246] hover:text-[#262626]'
                  }`}
                >
                  Your Order{' '}
                  <span key={pricePulseTick} className="tabular-nums ml-1 menu-price-pulse">
                    ({orderSummary.itemCount})
                  </span>
                </TactileButton>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area with Smooth Two-Phase View Transitions */}
        <main className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-6 sm:pt-8 pb-28">
          <div className="menu-view-stage" data-phase={viewPhase}>
            {renderedView === 'browse' ? (
              <>
                {/* Editorial Browse Filter & Per-Section Price Sort Toolbar */}
                <div className="mb-7 sm:mb-8 pb-5 border-b border-[#E3DDD2] flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="relative w-full sm:w-[230px] block shrink-0">
                      <span className="sr-only">Search dishes or ingredients</span>
                      <Search
                        className="w-3.5 h-3.5 text-[#8C857A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search dishes..."
                        className="w-full min-h-[44px] sm:min-h-[40px] pl-9 pr-3 bg-white border border-[#DCD7CE] text-[12.5px] font-sans-ui font-normal text-[#262626] placeholder:text-[#8C857A] focus:border-[#C59D5F] focus:outline-none transition-colors"
                      />
                    </label>

                    <div
                      role="group"
                      aria-label="Dietary and highlight filters"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {(
                        [
                          { id: 'veg-vegan', label: 'Veg / Vegan' },
                          { id: 'gluten-free', label: 'Gluten-Free' },
                          { id: 'favorites', label: 'Favorites' },
                        ] as const
                      ).map((opt) => {
                        const isPressed = dietaryFilter === opt.id;
                        return (
                          <TactileButton
                            key={opt.id}
                            type="button"
                            rippleTone={isPressed ? 'gold' : 'dark'}
                            aria-pressed={isPressed}
                            onClick={() => toggleDietary(opt.id)}
                            className={`min-h-[44px] sm:min-h-[40px] px-3 border text-[11px] font-sans-ui font-semibold uppercase tracking-[0.09em] whitespace-nowrap shrink-0 transition-colors ${
                              isPressed
                                ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                                : 'bg-white border-[#DCD7CE] text-[#555555] hover:border-[#262626] hover:text-[#262626]'
                            }`}
                          >
                            {opt.label}
                          </TactileButton>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                    <span className="font-sans-ui text-[12px] text-[#6E6A63] tabular-nums whitespace-nowrap">
                      {filteredDishes.length} of 50 dishes
                    </span>

                    <div className="flex items-center gap-2">
                      <label htmlFor="menu-price-sort" className="sr-only">
                        Sort dishes by price inside each section
                      </label>
                      <select
                        id="menu-price-sort"
                        value={priceSort}
                        onChange={(e) => setPriceSort(e.target.value as MenuPriceSort)}
                        className="min-h-[44px] sm:min-h-[40px] px-3 bg-white border border-[#DCD7CE] font-sans-ui text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#262626] focus:border-[#C59D5F] focus:outline-none transition-colors"
                      >
                        <option value="default">Sort: Featured</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                      </select>

                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setDietaryFilter('all');
                            setPriceSort('default');
                            setActiveCategory('all');
                          }}
                          className="min-h-[44px] sm:min-h-[40px] px-2 font-sans-ui text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A88246] hover:text-[#262626] whitespace-nowrap transition-colors"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {filteredDishes.length === 0 ? (
                <div
                  key={`empty-${filterKey}`}
                  className="menu-list-fade py-20 text-center space-y-4"
                >
                  <p className="font-display font-semibold text-[1.5rem] text-[#262626]">
                    No dishes matched that filter.
                  </p>
                  <p className="text-[14px] text-[#6E6A63]">
                    Try another keyword or clear your dietary filter to see all 50 dishes.
                  </p>
                  <TactileButton
                    type="button"
                    rippleTone="gold"
                    onClick={() => {
                      setSearchQuery('');
                      setDietaryFilter('all');
                      setPriceSort('default');
                      setActiveCategory('all');
                    }}
                    className="min-h-[44px] px-7 bg-[#1A1A1A] hover:bg-[#C59D5F] text-white hover:text-[#1A1A1A] text-[11px] font-semibold uppercase tracking-[0.16em]"
                  >
                    Show All 50 Dishes
                  </TactileButton>
                </div>
              ) : (
                <div key={filterKey} className="menu-list-fade space-y-12 sm:space-y-14">
                  {groupedSections.map(({ category, dishes }) => (
                    <section
                      key={category.id}
                      data-testid="menu-category-section"
                      aria-labelledby={`menu-cat-${category.id}`}
                      className="menu-section-block"
                    >
                      {/* Section Header matching homepage editorial hierarchy */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-end pb-6 border-b border-[#DDD6C9]">
                        <div className="md:col-span-8 space-y-2">
                          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A88246]">
                            <span>{category.label}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums text-[#6E6A63]">
                              {category.hours}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums text-[#6E6A63]">
                              {dishes.length} {dishes.length === 1 ? 'dish' : 'dishes'}
                            </span>
                          </div>
                          <h2
                            id={`menu-cat-${category.id}`}
                            className="font-display font-bold uppercase tracking-[0.12em] text-[1.6rem] sm:text-[2.1rem] text-[#262626] leading-tight"
                          >
                            {category.label}
                          </h2>
                          <div className="pt-0.5 flex items-center">
                            <BotanicalDivider tone="dark" className="justify-start" />
                          </div>
                          <p className="text-[14px] text-[#555555] max-w-[60ch] leading-[1.7] pt-1">
                            {category.intro}
                          </p>
                        </div>

                        <div className="md:col-span-4">
                          <div className="aspect-[16/9] md:aspect-[4/2.4] w-full overflow-hidden bg-[#1A1A1A]">
                            <ResilientImage
                              src={category.image}
                              alt={category.imageAlt}
                              priority
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Printed-Menu 2-Column Dish Ledger */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-12">
                        {dishes.map((dish, idx) => {
                          const qty = quantities[dish.id] ?? 0;
                          const isJustAdded = recentlyAddedId === dish.id;
                          return (
                            <article
                              key={dish.id}
                              data-testid="menu-dish-row"
                              className="group border-b border-[#E7E1D6] py-4 sm:py-5 flex items-start justify-between gap-3 sm:gap-4 transition-colors hover:bg-white/65 -mx-2 px-2"
                            >
                              {/* Clickable Dish Info Opens Detail Drawer */}
                              <button
                                type="button"
                                onClick={() => onOpenDishDetail(dish.id)}
                                className="rosa-tap-surface flex-1 min-w-0 text-left space-y-1 focus:outline-none group/dish py-0.5 rounded-[2px]"
                              >
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span className="font-sans-ui font-semibold text-[11px] text-[#A88246] tabular-nums shrink-0 tracking-[0.06em]">
                                    {String(idx + 1).padStart(2, '0')}.
                                  </span>
                                  <h3 className="font-display font-semibold text-[1.06rem] sm:text-[1.12rem] text-[#262626] group-hover/dish:text-[#A88246] transition-colors leading-snug order-last w-full sm:order-none sm:w-auto">
                                    {dish.name}
                                  </h3>
                                  {dish.dietary && (
                                    <span className="font-sans-ui text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8C7040]">
                                      · {dish.dietary}
                                    </span>
                                  )}
                                </div>
                                <p className="font-sans-ui text-[13.5px] text-[#555555] leading-snug line-clamp-2 sm:line-clamp-1 pl-0 sm:pl-6">
                                  {dish.shortDescription}
                                </p>
                                <span className="block font-sans-ui pl-0 sm:pl-6 pt-0.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#8C857A] group-hover/dish:text-[#262626] transition-colors">
                                  View details &amp; ingredients
                                </span>
                              </button>

                              {/* Crisp Montserrat Tabular INR Price & Tactile Add / Stepper */}
                              <div className="flex flex-col items-end gap-2 shrink-0 pt-0.5">
                                <span className="font-sans-ui text-[14px] font-semibold text-[#262626] tabular-nums whitespace-nowrap">
                                  {dish.price}
                                </span>

                                {qty === 0 ? (
                                  <TactileButton
                                    type="button"
                                    rippleTone={isJustAdded ? 'gold' : 'dark'}
                                    onClick={() => handleQuickAdd(dish)}
                                    aria-label={`Add ${dish.name} to order`}
                                    className={`inline-flex items-center gap-1 min-h-[38px] sm:min-h-[34px] px-3.5 sm:px-3 border text-[11px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap transition-colors ${
                                      isJustAdded
                                        ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white'
                                        : 'bg-white border-[#D6CEC0] text-[#262626] hover:bg-[#1A1A1A] hover:border-[#1A1A1A] hover:text-white'
                                    }`}
                                  >
                                    {isJustAdded ? (
                                      <>
                                        <Check className="w-3 h-3" aria-hidden="true" />
                                        <span>Added</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="w-3 h-3" aria-hidden="true" />
                                        <span>Add</span>
                                      </>
                                    )}
                                  </TactileButton>
                                ) : (
                                  <div className="inline-flex items-center border border-[#C59D5F] bg-white">
                                    <TactileButton
                                      type="button"
                                      rippleTone="dark"
                                      onClick={() => onUpdateQty(dish.id, -1)}
                                      aria-label={`Remove one ${dish.name}`}
                                      className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center text-[#262626] hover:bg-[#FAF6EE]"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </TactileButton>
                                    <span
                                      aria-live="polite"
                                      className="w-7 text-center font-sans-ui text-[12.5px] font-semibold text-[#262626] tabular-nums"
                                    >
                                      {qty}
                                    </span>
                                    <TactileButton
                                      type="button"
                                      rippleTone="dark"
                                      onClick={() => handleQuickAdd(dish)}
                                      aria-label={`Add another ${dish.name}`}
                                      className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center text-[#262626] hover:bg-[#FAF6EE]"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </TactileButton>
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}
              </>
            ) : (
              /* ===================== YOUR ORDER — SELECTED DISH CARDS & CALCULATED INR PRICES ===================== */
              <div className="space-y-8">
                {orderSummary.items.length === 0 ? (
                  <div className="menu-card-stagger py-20 text-center bg-white border border-[#E4DDD0] px-6 space-y-4">
                    <ShoppingBag
                      className="w-8 h-8 text-[#C59D5F] mx-auto stroke-[1.5]"
                      aria-hidden="true"
                    />
                    <h2 className="font-display font-semibold text-[1.6rem] text-[#262626]">
                      Your order list is empty
                    </h2>
                    <p className="text-[14px] text-[#6E6A63] max-w-md mx-auto leading-[1.7]">
                      Browse the 50 dishes across breakfast, tiffin, starters, main course, and desserts, then tap Add to build your table list and see calculated totals in INR.
                    </p>
                    <TactileButton
                      type="button"
                      rippleTone="gold"
                      onClick={() => onChangeView('browse')}
                      className="inline-flex items-center gap-2 min-h-[46px] px-7 bg-[#1A1A1A] hover:bg-[#C59D5F] text-white hover:text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.16em]"
                    >
                      <span>Browse 50 Dishes</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </TactileButton>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFD8CA] pb-4">
                      <div>
                        <p className="font-sans-ui text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A88246]">
                          Selected Cards
                        </p>
                        <h2 className="font-display font-bold text-[1.5rem] sm:text-[1.85rem] text-[#262626]">
                          <span className="font-sans-ui font-bold tabular-nums">
                            {orderSummary.itemCount}
                          </span>{' '}
                          {orderSummary.itemCount === 1 ? 'Dish' : 'Dishes'} Added
                        </h2>
                      </div>

                      <div className="flex items-center gap-3">
                        <TactileButton
                          type="button"
                          rippleTone="dark"
                          onClick={() => onChangeView('browse')}
                          className="rosa-underline-link min-h-[40px] px-2 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#A88246] hover:text-[#262626]"
                        >
                          + Add More Dishes
                        </TactileButton>
                        <TactileButton
                          type="button"
                          rippleTone="dark"
                          onClick={() => {
                            onClearOrder();
                            setLastSubmittedSummary(null);
                          }}
                          className="min-h-[40px] px-3.5 border border-[#DCD7CE] bg-white hover:border-[#9E2A2B] hover:text-[#9E2A2B] text-[11px] font-medium uppercase tracking-[0.12em] text-[#6E6A63]"
                        >
                          Clear All
                        </TactileButton>
                      </div>
                    </div>

                    {/* Added Dishes Listed One by One: Item Number, Name, Quantity & INR Price */}
                    <ol className="bg-white border border-[#E4DDD0] border-t-2 border-t-[#C59D5F]/75 divide-y divide-[#ECE6DA] list-none p-0 m-0">
                      {orderSummary.items.map((item, idx) => (
                        <li
                          key={item.dish.id}
                          data-testid="selected-dish-card"
                          style={{ animationDelay: `${Math.min(idx, 10) * 35}ms` }}
                          className="menu-card-stagger px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-6 transition-colors hover:bg-[#FAF9F6]/70"
                        >
                          <div className="flex items-baseline gap-3 sm:gap-4 min-w-0 flex-1">
                            <span className="font-sans-ui text-[12px] font-semibold text-[#A88246] tabular-nums shrink-0 w-6">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            <h3 className="font-display font-semibold text-[1.06rem] sm:text-[1.12rem] text-[#262626] leading-snug">
                              {item.dish.name}
                            </h3>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-5 pl-9 sm:pl-0 shrink-0">
                            <div className="inline-flex items-center border border-[#D6CEC0] bg-[#FAF9F6]">
                              <TactileButton
                                type="button"
                                rippleTone="dark"
                                onClick={() => onUpdateQty(item.dish.id, -1)}
                                aria-label={`Decrease quantity of ${item.dish.name}`}
                                className="w-9 h-9 flex items-center justify-center text-[#262626] hover:bg-white"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </TactileButton>
                              <span className="w-9 text-center font-sans-ui text-[13px] font-semibold text-[#262626] tabular-nums">
                                {item.quantity}
                              </span>
                              <TactileButton
                                type="button"
                                rippleTone="dark"
                                onClick={() => onUpdateQty(item.dish.id, 1)}
                                aria-label={`Increase quantity of ${item.dish.name}`}
                                className="w-9 h-9 flex items-center justify-center text-[#262626] hover:bg-white"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </TactileButton>
                            </div>

                            <span
                              key={`${item.dish.id}-${item.lineTotal}`}
                              className="menu-price-pulse font-sans-ui font-semibold text-[1.02rem] sm:text-[1.06rem] text-[#262626] tabular-nums text-right min-w-[72px]"
                            >
                              {formatInr(item.lineTotal)}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ol>

                    {/* Calculated Bill Summary Panel */}
                    <div className="menu-card-stagger bg-white border border-[#DFD8CA] p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 items-start">
                      <div className="lg:col-span-6 space-y-3">
                        <label
                          htmlFor="menu-order-note"
                          className="block font-sans-ui text-[11px] font-semibold uppercase tracking-[0.15em] text-[#262626]"
                        >
                          Table Note or Allergies (Optional)
                        </label>
                        <textarea
                          id="menu-order-note"
                          rows={3}
                          value={tableNote}
                          onChange={(e) => setTableNote(e.target.value)}
                          placeholder="Less spicy, nuts allergy, serve starters together..."
                          className="w-full px-4 py-3 bg-[#FAF9F6] border border-[#DCD7CE] text-[14px] font-sans-ui text-[#262626] placeholder:text-[#8C857A] focus:bg-white focus:border-[#C59D5F] focus:outline-none transition-colors"
                        />
                        {lastSubmittedSummary && (
                          <p
                            role="status"
                            className="menu-list-fade text-[13px] font-medium text-[#2D6A4F] bg-[#2D6A4F]/8 border border-[#2D6A4F]/25 px-4 py-3"
                          >
                            {lastSubmittedSummary}
                          </p>
                        )}
                      </div>

                      <div className="lg:col-span-6 space-y-3 lg:pl-6 lg:border-l lg:border-[#ECE6DA] font-sans-ui">
                        <div className="flex items-baseline justify-between text-[14px] text-[#555555]">
                          <span>
                            Subtotal ({orderSummary.itemCount}{' '}
                            {orderSummary.itemCount === 1 ? 'dish' : 'dishes'})
                          </span>
                          <span className="tabular-nums font-semibold text-[#262626]">
                            {formatInr(orderSummary.subtotal)}
                          </span>
                        </div>

                        <div className="flex items-baseline justify-between text-[14px] text-[#555555]">
                          <span>Service Charge (10%)</span>
                          <span className="tabular-nums font-semibold text-[#262626]">
                            {formatInr(orderSummary.serviceCharge)}
                          </span>
                        </div>

                        <div className="pt-3 border-t border-[#DFD8CA] flex items-baseline justify-between">
                          <span className="font-display font-semibold text-[1.15rem] text-[#262626]">
                            Estimated Total
                          </span>
                          <strong
                            key={`total-${orderSummary.total}`}
                            data-testid="order-grand-total"
                            className="menu-price-pulse font-sans-ui font-bold text-[1.55rem] text-[#262626] tabular-nums"
                          >
                            {formatInr(orderSummary.total)}
                          </strong>
                        </div>

                        <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                          <TactileButton
                            type="button"
                            rippleTone="gold"
                            onClick={handleSubmitOrderList}
                            className="rosa-hero-luxury-cta flex-1 min-h-[48px] px-6 inline-flex items-center justify-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.16em]"
                          >
                            <span>Save Order List</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </TactileButton>
                          <TactileButton
                            type="button"
                            rippleTone="dark"
                            onClick={onOpenReservation}
                            className="min-h-[48px] px-5 border border-[#DCD7CE] bg-[#FAF9F6] hover:border-[#262626] text-[#262626] text-[11.5px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0"
                          >
                            Book a Table
                          </TactileButton>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Compact Fixed Bottom Bar Outside Transformed Shell so It Always Pins to Viewport Bottom */}
      {transitionState === 'entered' &&
        viewMode === 'browse' &&
        orderSummary.itemCount > 0 && (
          <div className="menu-bottom-bar-enter fixed bottom-0 inset-x-0 z-[55] bg-[#1A1A1A]/96 backdrop-blur-[10px] border-t border-[#C59D5F]/45 text-white px-4 pt-3 sm:px-8">
            <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2.5 min-w-0 font-sans-ui">
                <span className="text-[11.5px] sm:text-[12px] font-medium uppercase tracking-[0.12em] text-[#E5C98E] whitespace-nowrap tabular-nums">
                  {orderSummary.itemCount}{' '}
                  {orderSummary.itemCount === 1 ? 'dish' : 'dishes'}
                </span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span
                  key={`bar-${orderSummary.subtotal}`}
                  className="menu-price-pulse font-sans-ui font-bold text-[1rem] sm:text-[1.12rem] text-white tabular-nums whitespace-nowrap"
                >
                  {formatInr(orderSummary.subtotal)}
                </span>
              </div>
              <TactileButton
                type="button"
                rippleTone="dark"
                onClick={() => onChangeView('order')}
                className="min-h-[42px] px-4 sm:px-6 bg-[#C59D5F] hover:bg-[#D8B477] text-[#1A1A1A] text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span className="sm:hidden">View Order</span>
                <span className="hidden sm:inline">View Order Cards</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </TactileButton>
            </div>
          </div>
        )}

      {/* Dish Detail Slide-Over Drawer with Enter & Exit Animations */}
      {drawerDish && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dish-detail-title"
          className="fixed inset-0 z-[60] flex justify-end"
        >
          <div
            aria-hidden="true"
            data-closing={drawerClosing ? 'true' : 'false'}
            onClick={onCloseDishDetail}
            className="dish-drawer-backdrop absolute inset-0 bg-[#0D0C0A]/65 backdrop-blur-[2px]"
          />

          <div
            data-testid="dish-detail-drawer"
            data-closing={drawerClosing ? 'true' : 'false'}
            className="dish-drawer-panel relative z-10 w-full max-w-[480px] h-full bg-[#FAF9F6] text-[#262626] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Drawer Header Image */}
            <div className="relative aspect-[16/10] w-full shrink-0 bg-[#1A1A1A] overflow-hidden">
              <ResilientImage
                src={drawerDish.image}
                alt={drawerDish.name}
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/58 via-transparent to-black/32"
              />
              <TactileButton
                type="button"
                rippleTone="gold"
                onClick={onCloseDishDetail}
                aria-label="Close dish details"
                className="absolute top-4 right-4 w-11 h-11 flex items-center justify-center bg-[#1A1A1A]/80 hover:bg-[#1A1A1A] text-white border border-white/25"
              >
                <X className="w-4 h-4" />
              </TactileButton>
              <span className="font-sans-ui absolute bottom-3 left-5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C98E]">
                {categoryLabelById(drawerDish.category)}
                {drawerDish.dietary ? ` · ${drawerDish.dietary}` : ''}
              </span>
            </div>

            {/* Drawer Scrollable Info */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#E3DDD2] pb-4">
                <div>
                  <h2
                    id="dish-detail-title"
                    className="font-display font-bold text-[1.45rem] sm:text-[1.65rem] text-[#262626] leading-tight"
                  >
                    {drawerDish.name}
                  </h2>
                  <p className="mt-1 font-sans-ui text-[13.5px] text-[#6E6A63]">
                    {drawerDish.shortDescription}
                  </p>
                </div>
                <span className="font-sans-ui font-bold text-[1.2rem] text-[#262626] tabular-nums whitespace-nowrap shrink-0 pt-1">
                  {drawerDish.price}
                </span>
              </div>

              <p className="font-sans-ui text-[14.5px] leading-[1.7] text-[#45413B]">
                {drawerDish.fullDescription}
              </p>

              {/* Hairline 2x2 Key Specs */}
              <div className="grid grid-cols-2 border border-[#E3DDD2] bg-white divide-x divide-y divide-[#ECE6DA] text-[13px] font-sans-ui">
                <div className="p-3.5">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8C857A]">
                    Prep Time
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1.5 font-medium text-[#262626] tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#A88246]" aria-hidden="true" />
                    {drawerDish.prepTime}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8C857A]">
                    Serving
                  </span>
                  <span className="mt-1 block font-medium text-[#262626]">
                    {drawerDish.servingSize}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8C857A]">
                    Spice Level
                  </span>
                  <span className="mt-1 block font-medium text-[#262626]">
                    {drawerDish.spiceLevel}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8C857A]">
                    Energy (est.)
                  </span>
                  <span className="mt-1 block font-medium text-[#262626] tabular-nums">
                    {drawerDish.calories}
                  </span>
                </div>
              </div>

              <div className="space-y-2 border-b border-[#ECE6DA] pb-4 font-sans-ui">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#262626]">
                  Ingredients
                </h3>
                <p className="text-[13.5px] leading-relaxed text-[#555555]">
                  {drawerDish.ingredients.join(' · ')}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13.5px] font-sans-ui">
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#262626] mb-1">
                    Allergens
                  </h3>
                  <p className="text-[#555555]">{drawerDish.allergens.join(', ')}</p>
                </div>
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#262626] mb-1">
                    Good With
                  </h3>
                  <p className="text-[#555555]">{drawerDish.pairing}</p>
                </div>
              </div>
            </div>

            {/* Sticky Drawer Footer with Live Calculated INR Add Price */}
            <div className="menu-drawer-footer-safe shrink-0 bg-white border-t border-[#E3DDD2] px-5 sm:px-6 pt-4 flex items-center gap-3">
              <div className="inline-flex items-center border border-[#D6CEC0] bg-[#FAF9F6] shrink-0">
                <TactileButton
                  type="button"
                  rippleTone="dark"
                  onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-11 h-11 flex items-center justify-center text-[#262626] hover:bg-white"
                >
                  <Minus className="w-3.5 h-3.5" />
                </TactileButton>
                <span className="w-8 text-center font-sans-ui text-[13.5px] font-semibold text-[#262626] tabular-nums">
                  {detailQty}
                </span>
                <TactileButton
                  type="button"
                  rippleTone="dark"
                  onClick={() => setDetailQty((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="w-11 h-11 flex items-center justify-center text-[#262626] hover:bg-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                </TactileButton>
              </div>

              <TactileButton
                type="button"
                rippleTone="gold"
                onClick={handleAddFromDetail}
                className="rosa-hero-luxury-cta flex-1 min-h-[46px] px-5 inline-flex items-center justify-center gap-2 font-sans-ui text-[11.5px] font-semibold uppercase tracking-[0.14em]"
              >
                <span>Add to Order</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {formatInr(drawerDish.priceValue * detailQty)}
                </span>
              </TactileButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
