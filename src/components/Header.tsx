import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Menu, ShoppingBag, X } from 'lucide-react';
import type { LanguageCode, LocalizedStrings } from '../data/rosaContent';
import { LOCALIZED_COPY } from '../data/rosaContent';

interface HeaderProps {
  scrolled: boolean;
  showClaimCta: boolean;
  language: LanguageCode;
  copy: LocalizedStrings;
  onLanguageChange: (lang: LanguageCode) => void;
  onOpenReservations: () => void;
  onOpenFullMenu: () => void;
  onOpenStore: () => void;
  onOpenClaim: (triggerEl: HTMLElement | null) => void;
  storeItemCount: number;
}

export function Header({
  scrolled,
  showClaimCta,
  language,
  copy,
  onLanguageChange,
  onOpenReservations,
  onOpenFullMenu,
  onOpenStore,
  onOpenClaim,
  storeItemCount,
}: HeaderProps) {
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const featuresRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (featuresRef.current && !featuresRef.current.contains(e.target as Node)) {
        setFeaturesOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFeaturesOpen(false);
        setLangOpen(false);
        setMobileDrawerOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileDrawerOpen]);

  const scrollToSection = (id: string) => {
    setFeaturesOpen(false);
    setMobileDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navTextColor = scrolled
    ? 'text-[#262626] hover:text-[#C59D5F]'
    : 'text-white/95 hover:text-[#C59D5F]';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 py-3.5 md:py-4 transition-[background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled
            ? 'bg-white/96 backdrop-blur-[8px] border-b border-[#ECECEC] shadow-[0_2px_16px_rgba(0,0,0,0.04)]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5 md:px-8 grid grid-cols-[1fr_auto_1fr] md:flex items-center justify-between gap-2 md:gap-4">
          {/* Mobile Left Hamburger Trigger (>= 44x44px) */}
          <div className="flex md:hidden items-center justify-start">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileDrawerOpen}
              className={`anim-nav-enter flex items-center justify-center w-11 h-11 -ml-2 rounded transition-colors ${
                scrolled ? 'text-[#262626]' : 'text-white'
              }`}
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>

          {/* Desktop Left Navigation Zone */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-4 lg:gap-7 flex-1"
          >
            <a
              href="/menu"
              onClick={(e) => {
                e.preventDefault();
                setFeaturesOpen(false);
                setLangOpen(false);
                onOpenFullMenu();
              }}
              className={`anim-nav-enter rosa-nav-link text-[11px] lg:text-[12px] font-medium uppercase tracking-[0.18em] whitespace-nowrap shrink-0 transition-colors ${navTextColor}`}
            >
              {copy.navMenu}
            </a>

            <button
              type="button"
              onClick={onOpenReservations}
              className={`anim-nav-enter rosa-nav-link text-[11px] lg:text-[12px] font-medium uppercase tracking-[0.18em] whitespace-nowrap shrink-0 transition-colors ${navTextColor}`}
            >
              {copy.navReservations}
            </button>

            <div className="relative" ref={featuresRef}>
              <button
                type="button"
                aria-expanded={featuresOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setFeaturesOpen((prev) => !prev);
                  setLangOpen(false);
                }}
                className={`anim-nav-enter rosa-nav-link text-[11px] lg:text-[12px] font-medium uppercase tracking-[0.18em] whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${navTextColor}`}
              >
                <span>{copy.navFeatures}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    featuresOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {featuresOpen && (
                <div
                  role="menu"
                  aria-label="Restaurant highlights"
                  className="absolute left-0 top-full mt-2 w-56 bg-white border border-[#ECECEC] shadow-[0_12px_36px_rgba(0,0,0,0.12)] py-2 z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => scrollToSection('story')}
                    className="w-full text-left px-5 py-2.5 text-[12px] tracking-[0.06em] text-[#262626] hover:bg-[#FAF9F6] hover:text-[#C59D5F] transition-colors"
                  >
                    Discover Our Story
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => scrollToSection('blend')}
                    className="w-full text-left px-5 py-2.5 text-[12px] tracking-[0.06em] text-[#262626] hover:bg-[#FAF9F6] hover:text-[#C59D5F] transition-colors"
                  >
                    Coffee Roastery
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setFeaturesOpen(false);
                      onOpenFullMenu();
                    }}
                    className="w-full text-left px-5 py-2.5 text-[12px] tracking-[0.06em] text-[#262626] hover:bg-[#FAF9F6] hover:text-[#C59D5F] transition-colors"
                  >
                    Interactive Seasonal Menu
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => scrollToSection('testimonials')}
                    className="w-full text-left px-5 py-2.5 text-[12px] tracking-[0.06em] text-[#262626] hover:bg-[#FAF9F6] hover:text-[#C59D5F] transition-colors"
                  >
                    Guest Voices
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Center Brand Wordmark */}
          <div className="flex justify-center shrink-0">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('hero');
              }}
              aria-label="rosa home"
              className={`anim-nav-enter font-display font-bold lowercase text-[1.75rem] sm:text-[1.95rem] tracking-[0.06em] leading-none whitespace-nowrap shrink-0 transition-colors ${
                scrolled ? 'text-[#262626]' : 'text-white'
              }`}
            >
              rosa
            </a>
          </div>

          {/* Desktop Right Navigation Zone */}
          <div className="hidden md:flex items-center justify-end gap-5 flex-1">
            <div
              className={`flex items-center gap-4 lg:gap-7 transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                showClaimCta ? 'translate-x-0' : 'translate-x-[188px]'
              }`}
            >
              <div className="relative" ref={langRef}>
                <button
                  type="button"
                  aria-expanded={langOpen}
                  aria-haspopup="menu"
                  aria-label={`Select language, current ${copy.label}`}
                  onClick={() => {
                    setLangOpen((prev) => !prev);
                    setFeaturesOpen(false);
                  }}
                  className={`anim-nav-enter rosa-nav-link text-[11px] lg:text-[12px] font-medium uppercase tracking-[0.18em] whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${navTextColor}`}
                >
                  <span>{language === 'EN' ? 'English' : copy.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      langOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {langOpen && (
                  <div
                    role="menu"
                    aria-label="Language options"
                    className="absolute right-0 top-full mt-2 w-44 bg-white border border-[#ECECEC] shadow-[0_12px_36px_rgba(0,0,0,0.12)] py-2 z-50"
                  >
                    {(Object.keys(LOCALIZED_COPY) as LanguageCode[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        role="menuitemradio"
                        aria-checked={language === code}
                        onClick={() => {
                          onLanguageChange(code);
                          setLangOpen(false);
                        }}
                        className={`w-full text-left px-5 py-2.5 text-[12px] tracking-[0.06em] flex items-center justify-between transition-colors ${
                          language === code
                            ? 'text-[#C59D5F] font-semibold bg-[#FAF9F6]'
                            : 'text-[#262626] hover:bg-[#FAF9F6] hover:text-[#C59D5F]'
                        }`}
                      >
                        <span>{LOCALIZED_COPY[code].label}</span>
                        <span className="text-[10px] uppercase tracking-widest opacity-70">{code}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenStore}
                className={`anim-nav-enter rosa-nav-link text-[11px] lg:text-[12px] font-medium uppercase tracking-[0.18em] whitespace-nowrap shrink-0 transition-colors ${navTextColor}`}
              >
                <span>{copy.navStore}</span>
                {storeItemCount > 0 && (
                  <span className="ml-1 text-[#C59D5F] font-semibold tabular-nums">
                    ({storeItemCount})
                  </span>
                )}
              </button>
            </div>

            {/* Reserved CTA Slot (Desktop) — prevents layout shift (CLS = 0) */}
            <div className="w-[168px] h-[40px] flex items-center justify-end shrink-0">
              <button
                type="button"
                data-claim-header-cta="desktop"
                onClick={(e) => onOpenClaim(e.currentTarget)}
                aria-hidden={!showClaimCta}
                tabIndex={showClaimCta ? 0 : -1}
                className={`group relative overflow-hidden rosa-header-luxury-cta inline-flex items-center justify-center gap-2 h-[40px] px-4 text-[11px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0 ${
                  showClaimCta
                    ? 'opacity-100 scale-100 translate-y-0 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] pointer-events-auto'
                    : 'opacity-0 scale-95 translate-y-1 pointer-events-none'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2.5px] border border-[#1A1A1A]/22 transition-colors duration-300 group-hover:border-[#1A1A1A]/40"
                />
                <span
                  aria-hidden="true"
                  className="rosa-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-80"
                />
                <span
                  aria-hidden="true"
                  className="relative z-10 w-1.5 h-1.5 rotate-45 border border-[#161412]/55 bg-[#FFF8E4]/80 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-[135deg]"
                />
                <span className="relative z-10">Claim 20% Off</span>
                <ArrowRight
                  aria-hidden="true"
                  className="relative z-10 w-3 h-3 text-[#161412] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
                />
              </button>
            </div>
          </div>

          {/* Mobile Right Reserved CTA Slot — prevents layout shift (CLS = 0) */}
          <div className="flex md:hidden items-center justify-end">
            <div className="w-[122px] h-[40px] flex items-center justify-end shrink-0">
              <button
                type="button"
                data-claim-header-cta="mobile"
                onClick={(e) => onOpenClaim(e.currentTarget)}
                aria-hidden={!showClaimCta}
                tabIndex={showClaimCta ? 0 : -1}
                className={`rosa-cta-handoff h-[40px] px-2.5 bg-[var(--rosa-gold)] hover:bg-[var(--rosa-gold-hover)] text-[var(--rosa-surface-charcoal)] hover:text-white text-[10.5px] font-semibold uppercase tracking-[0.09em] whitespace-nowrap shrink-0 ${
                  showClaimCta
                    ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                    : 'opacity-0 scale-95 translate-y-1 pointer-events-none'
                }`}
              >
                Claim 20% Off
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex justify-end anim-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="anim-drawer-slide relative z-10 w-[84%] max-w-[340px] h-full bg-[#1A1A1A] text-white flex flex-col justify-between p-6 overflow-y-auto shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-white/15 pb-5">
                <span className="font-display lowercase font-bold text-[1.75rem] tracking-[0.06em] text-white">
                  rosa
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex items-center justify-center w-11 h-11 text-[#F0ECE4] hover:text-[#C59D5F] transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="mt-8 flex flex-col gap-2" aria-label="Mobile drawer links">
                <button
                  type="button"
                  onClick={() => scrollToSection('story')}
                  className="text-left min-h-[44px] py-2.5 text-[13px] uppercase tracking-[0.18em] text-[#F0ECE4] hover:text-[#C59D5F] transition-colors"
                >
                  Discover Our Story
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('blend')}
                  className="text-left min-h-[44px] py-2.5 text-[13px] uppercase tracking-[0.18em] text-[#F0ECE4] hover:text-[#C59D5F] transition-colors"
                >
                  The Perfect Blend
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenClaim(null);
                  }}
                  className="text-left min-h-[44px] py-2.5 text-[13px] uppercase tracking-[0.18em] text-[#C59D5F] font-semibold hover:text-white transition-colors"
                >
                  Claim 20% Off
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenReservations();
                  }}
                  className="text-left min-h-[44px] py-2.5 text-[13px] uppercase tracking-[0.18em] text-[#F0ECE4] hover:text-[#C59D5F] transition-colors"
                >
                  {copy.navReservations}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenFullMenu();
                  }}
                  className="text-left min-h-[44px] py-2.5 text-[13px] uppercase tracking-[0.18em] text-[#F0ECE4] hover:text-[#C59D5F] transition-colors"
                >
                  {copy.navMenu}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenStore();
                  }}
                  className="flex items-center justify-between text-left min-h-[44px] py-2.5 text-[13px] uppercase tracking-[0.18em] text-[#F0ECE4] hover:text-[#C59D5F] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-[#C59D5F]" />
                    <span>{copy.navStore}</span>
                  </span>
                  {storeItemCount > 0 && (
                    <span className="text-[#C59D5F] tabular-nums">{storeItemCount}</span>
                  )}
                </button>
              </nav>

              <div className="mt-8 pt-6 border-t border-white/15">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#C59D5F] mb-3">
                  Language
                </p>
                <div className="flex items-center gap-2">
                  {(Object.keys(LOCALIZED_COPY) as LanguageCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onLanguageChange(code)}
                      className={`min-h-[44px] px-3.5 text-[11px] uppercase tracking-[0.16em] border transition-colors ${
                        language === code
                          ? 'border-[#C59D5F] text-[#C59D5F] bg-[#C59D5F]/10'
                          : 'border-white/20 text-[#F0ECE4] hover:border-white/50'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-white/10 text-[12px] text-[#F0ECE4]/75 space-y-1">
              <p className="text-white font-medium">18 Park Street, Kolkata</p>
              <p>Tue – Sun · 08:30 – 23:00</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
