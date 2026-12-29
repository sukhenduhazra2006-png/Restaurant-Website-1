import React, { useEffect, useRef, useState } from 'react';
import { validateNewsletterEmail } from '../utils/rosaLogic';
import { smoothScrollToY } from '../utils/smoothScroll';
import { BotanicalDivider, FooterTopNotch } from './BotanicalOrnaments';

export function Footer({
  onOpenReservations,
  onNewsletterSuccess,
}: {
  onOpenReservations: () => void;
  onNewsletterSuccess: (message: string) => void;
}) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [visible, setVisible] = useState(false);
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleScrollTop = () => {
    smoothScrollToY(0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateNewsletterEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setSubscribed(true);
    setEmail('');
    onNewsletterSuccess('Welcome to the rosa Kolkata Seasonal Journal.');
  };

  const fadeClass = (delayMs: number) =>
    `transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
    }`;

  return (
    <footer
      id="footer"
      ref={footerRef}
      data-band-dark="true"
      className="relative bg-[#1A1A1A] text-[#F0ECE4] pt-20 pb-12 px-6 md:px-10 mt-6"
    >
      <FooterTopNotch onScrollTop={handleScrollTop} />

      <div className="max-w-[1200px] mx-auto">
        <div className="text-center mb-12">
          <span className="font-display lowercase font-bold text-[2.1rem] tracking-[0.06em] text-white">
            rosa
          </span>
          <BotanicalDivider tone="light" className="mt-4" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-12 border-b border-white/10 text-center md:text-left">
          {/* Column 1: Location & Hours */}
          <div className="space-y-3">
            <h3 className="font-display text-[13px] font-bold uppercase tracking-[0.18em] text-[#C59D5F]">
              Location &amp; Hours
            </h3>
            <p
              style={{ transitionDelay: visible ? '80ms' : '0ms' }}
              className={`text-[14px] leading-relaxed text-[#F0ECE4]/85 ${fadeClass(80)}`}
            >
              18 Park Street, Taltala
              <br />
              Kolkata 700016
            </p>
            <p
              style={{ transitionDelay: visible ? '160ms' : '0ms' }}
              className={`text-[13px] leading-relaxed text-[#F0ECE4]/70 tabular-nums ${fadeClass(160)}`}
            >
              Tuesday – Sunday · 08:30 – 23:00
              <br />
              Roastery Bar opens 08:30 · Dinner from 17:30
            </p>
          </div>

          {/* Column 2: Reservations & Contact */}
          <div className="space-y-3">
            <h3 className="font-display text-[13px] font-bold uppercase tracking-[0.18em] text-[#C59D5F]">
              Reservations &amp; Contact
            </h3>
            <p
              style={{ transitionDelay: visible ? '120ms' : '0ms' }}
              className={`text-[14px] leading-relaxed text-[#F0ECE4]/85 tabular-nums ${fadeClass(120)}`}
            >
              +91 33 4012 1480
              <br />
              concierge@rosa-kolkata.com
            </p>
            <div>
              <button
                type="button"
                onClick={onOpenReservations}
                className="rosa-underline-link min-h-[44px] inline-flex items-center text-[12px] font-semibold uppercase tracking-[0.18em] text-[#C59D5F] hover:text-white transition-colors"
              >
                Book an Evening Table
              </button>
            </div>
          </div>

          {/* Column 3: Newsletter Signup & Social Icons */}
          <div className="space-y-3">
            <h3 className="font-display text-[13px] font-bold uppercase tracking-[0.18em] text-[#C59D5F]">
              Seasonal Journal
            </h3>
            <p
              style={{ transitionDelay: visible ? '160ms' : '0ms' }}
              className={`text-[13px] text-[#F0ECE4]/75 ${fadeClass(160)}`}
            >
              Receive seasonal menu notes and roastery micro-lot releases.
            </p>
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2">
              <div className="flex items-stretch">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address for newsletter
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="flex-1 min-h-[44px] px-3.5 bg-white/8 border border-white/15 text-[13px] text-white placeholder:text-white/45 focus:border-[#C59D5F] focus:outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-5 bg-[#C59D5F] hover:bg-[#A88246] text-[#1A1A1A] text-[11px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap shrink-0 transition-colors"
                >
                  Join
                </button>
              </div>
              {error && (
                <p role="alert" className="text-[12px] text-[#F4A261]">
                  {error}
                </p>
              )}
              {subscribed && !error && (
                <p className="text-[12px] text-[#C59D5F]">
                  Subscribed to the seasonal dispatch.
                </p>
              )}
            </form>

            {/* Social Links */}
            <div className="pt-2 flex items-center justify-center md:justify-start gap-4">
              <a
                href="#instagram"
                onClick={(e) => {
                  e.preventDefault();
                  onNewsletterSuccess('Follow @rosakolkata for daily roastery & kitchen dispatches.');
                }}
                aria-label="rosa on Instagram"
                className="w-11 h-11 flex items-center justify-center border border-white/15 text-[#F0ECE4] hover:border-[#C59D5F] hover:text-[#C59D5F] transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-4 h-4" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="#facebook"
                onClick={(e) => {
                  e.preventDefault();
                  onNewsletterSuccess('Connect with rosa Kolkata Dining & Roastery.');
                }}
                aria-label="rosa on Facebook"
                className="w-11 h-11 flex items-center justify-center border border-white/15 text-[#F0ECE4] hover:border-[#C59D5F] hover:text-[#C59D5F] transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-4 h-4" aria-hidden="true">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#F0ECE4]/55 tracking-[0.06em]">
          <p
            style={{ transitionDelay: visible ? '200ms' : '0ms' }}
            className={fadeClass(200)}
          >
            &copy; {new Date().getFullYear()} rosa Kolkata. All rights reserved.
          </p>
          <p
            style={{ transitionDelay: visible ? '240ms' : '0ms' }}
            className={fadeClass(240)}
          >
            Restaurant · Bar · Coffee Roastery · Est. 2014
          </p>
        </div>
      </div>
    </footer>
  );
}
