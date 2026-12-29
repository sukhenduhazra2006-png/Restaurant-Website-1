import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Copy,
  MessageCircle,
  PlusSquare,
  RotateCcw,
  Share,
  X,
} from 'lucide-react';
import { ROSA_IMAGES } from '../data/rosaContent';
import {
  formatBirthdayDdMm,
  formatCountdown,
  validateClaimOffer,
  type ClaimOfferInput,
} from '../utils/rosaLogic';
import { BotanicalLeafIcon, ResilientImage } from './BotanicalOrnaments';
import { RippleLayer, useTactileRipples } from './TactileFeedback';

export type ClaimTransitionState = 'entering' | 'entered' | 'exiting';
type ClaimStep = 'form' | 'waiting' | 'verified';

const INITIAL_COUNTDOWN_SECONDS = 300; // 5 minutes

const MONTH_OPTIONS = [
  { value: '01', label: '01 · Jan' },
  { value: '02', label: '02 · Feb' },
  { value: '03', label: '03 · Mar' },
  { value: '04', label: '04 · Apr' },
  { value: '05', label: '05 · May' },
  { value: '06', label: '06 · Jun' },
  { value: '07', label: '07 · Jul' },
  { value: '08', label: '08 · Aug' },
  { value: '09', label: '09 · Sep' },
  { value: '10', label: '10 · Oct' },
  { value: '11', label: '11 · Nov' },
  { value: '12', label: '12 · Dec' },
] as const;

const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) =>
  String(i + 1).padStart(2, '0')
);

const STEP_LIST: ReadonlyArray<{ id: ClaimStep; num: string; label: string }> = [
  { id: 'form', num: '01', label: 'Details' },
  { id: 'waiting', num: '02', label: 'Verify' },
  { id: 'verified', num: '03', label: 'Pass' },
];

interface ClaimOfferPageProps {
  mounted: boolean;
  transitionState: ClaimTransitionState;
  onClose: () => void;
}

export function ClaimOfferPage({
  mounted,
  transitionState,
  onClose,
}: ClaimOfferPageProps) {
  const [step, setStep] = useState<ClaimStep>('form');
  const [form, setForm] = useState<ClaimOfferInput>({
    firstName: '',
    birthDay: '',
    birthMonth: '',
    email: '',
    consent: false,
  });
  const [errors, setErrors] = useState<
    Partial<Record<'firstName' | 'birthday' | 'email' | 'consent', string>>
  >({});
  const [shakeEpoch, setShakeEpoch] = useState(0);
  const [consentBurstId, setConsentBurstId] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_COUNTDOWN_SECONDS);
  const [copiedCode, setCopiedCode] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  const backRipple = useTactileRipples();
  const closeRipple = useTactileRipples();
  const submitRipple = useTactileRipples();
  const verifyRipple = useTactileRipples();
  const resetRipple = useTactileRipples();
  const copyRipple = useTactileRipples();
  const doneRipple = useTactileRipples();

  const hasFocusedRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Move focus once on open without forcing scroll jumps on subsequent re-renders
  useEffect(() => {
    if (!mounted) {
      hasFocusedRef.current = false;
      return;
    }
    if (hasFocusedRef.current) return;
    hasFocusedRef.current = true;

    const timer = window.setTimeout(() => {
      headingRef.current?.focus({ preventScroll: true });
    }, 30);

    return () => window.clearTimeout(timer);
  }, [mounted]);

  // Stable Escape listener
  useEffect(() => {
    if (!mounted) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mounted]);

  // Countdown tick while waiting for WhatsApp verification
  useEffect(() => {
    if (!mounted || step !== 'waiting') return;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [mounted, step]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!mounted) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateClaimOffer(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      setShakeEpoch((prev) => prev + 1);
      return;
    }

    setErrors({});
    setSecondsLeft(INITIAL_COUNTDOWN_SECONDS);
    setStep('waiting');
  };

  const handleConsentChange = (checked: boolean) => {
    setForm((prev) => ({ ...prev, consent: checked }));
    if (checked) {
      setConsentBurstId((prev) => prev + 1);
    }
    if (errors.consent) {
      setErrors((prev) => ({ ...prev, consent: undefined }));
    }
  };

  const handleSimulateVerified = () => {
    setCopiedCode(false);
    setStep('verified');
  };

  const handleResetVerification = () => {
    setSecondsLeft(INITIAL_COUNTDOWN_SECONDS);
    setStep('waiting');
  };

  const handleStartOver = () => {
    setErrors({});
    setSecondsLeft(INITIAL_COUNTDOWN_SECONDS);
    setStep('form');
  };

  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText('ROSA20');
      }
    } catch {
      // Clipboard API may be blocked in restricted contexts; visual confirmation still provides feedback
    }
    setCopiedCode(true);
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedCode(false);
    }, 2200);
  };

  const formattedBirthday =
    form.birthDay && form.birthMonth
      ? formatBirthdayDdMm(form.birthDay, form.birthMonth)
      : '—';
  const progressRatio = Math.max(0, Math.min(1, secondsLeft / INITIAL_COUNTDOWN_SECONDS));
  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);
  const currentStepIdx = STEP_LIST.findIndex((s) => s.id === step);

  return (
    <>
      {/* Editorial obsidian veil fading behind the /claim sheet */}
      <div
        aria-hidden="true"
        data-state={transitionState}
        className="claim-page-backdrop fixed inset-0 z-40 bg-[#0D0C0A]/78 backdrop-blur-[4px] pointer-events-none"
      />

      <div
        data-state={transitionState}
        data-testid="claim-offer-page"
        role="region"
        aria-label="Claim 20% Off Guest Offer"
        className="claim-page-shell fixed inset-0 z-50 overflow-y-auto bg-[#FAF8F3] text-[var(--rosa-text-body)]"
      >
        {/* Dedicated Top Bar */}
        <header
          data-surface="dark"
          className="claim-stage-topbar sticky top-0 z-20 bg-[#141210]/96 backdrop-blur-[10px] text-[var(--rosa-fg)]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-[64px] grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="flex items-center justify-start">
              <button
                type="button"
                onPointerDown={backRipple.spawnRipple}
                onClick={onClose}
                className="group rosa-tactile-btn inline-flex items-center gap-2.5 min-h-[44px] px-3 -ml-3 text-[11px] font-medium uppercase tracking-[0.18em] text-[#F0ECE4] hover:text-[#EAD19B] whitespace-nowrap shrink-0"
              >
                <RippleLayer ripples={backRipple.ripples} />
                <ArrowLeft
                  className="relative z-10 w-4 h-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-1"
                  aria-hidden="true"
                />
                <span className="relative z-10">Back</span>
              </button>
            </div>

            <span className="font-display font-bold lowercase text-[1.7rem] tracking-[0.08em] text-white leading-none select-none">
              rosa
            </span>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onPointerDown={closeRipple.spawnRipple}
                onClick={onClose}
                aria-label="Close offer page"
                className="group rosa-tactile-btn inline-flex items-center justify-center w-10 h-10 border border-white/15 hover:border-[#C59D5F]/75 text-[#F0ECE4] hover:text-[#EAD19B] shrink-0"
              >
                <RippleLayer ripples={closeRipple.ripples} />
                <X
                  className="relative z-10 w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-90"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
          <span
            aria-hidden="true"
            className="claim-stage-gold-rule pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#C59D5F]/75 to-transparent"
          />
        </header>

        {/* Main Two-Surface Editorial Layout (Dark Invitation Column + Light Atelier Form Column) */}
        <main className="min-h-[calc(100vh-64px)] grid grid-cols-1 lg:grid-cols-12">
          {/* DARK SECTION — Atmospheric Candlelit Offer Invitation */}
          <section
            data-surface="dark"
            aria-labelledby="claim-offer-heading"
            className="claim-stage-dark relative lg:col-span-5 lg:sticky lg:top-[64px] lg:h-[calc(100vh-64px)] overflow-hidden bg-[#141210] text-[var(--rosa-fg)] px-5 py-6 sm:px-10 sm:py-9 lg:px-11 lg:py-10 flex flex-col justify-between border-b lg:border-b-0 border-[#C59D5F]/20"
          >
            {/* Subtle candlelit dining room backdrop texture veiled behind deep scrim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.22]"
            >
              <ResilientImage
                src={ROSA_IMAGES.storyPair[0].src}
                alt=""
                hideFallbackText
                className="w-full h-full object-cover scale-[1.03]"
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 22% 18%, rgba(97,43,39,0.28) 0%, rgba(20,18,16,0.9) 56%, rgba(16,14,12,0.98) 100%)',
              }}
            />

            {/* Architectural inner hairline frame with champagne corner chamfers */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute inset-5 border border-[#C59D5F]/18"
            >
              <span className="absolute -top-px -left-px w-3 h-3 border-t border-l border-[#C59D5F]/65" />
              <span className="absolute -top-px -right-px w-3 h-3 border-t border-r border-[#C59D5F]/65" />
              <span className="absolute -bottom-px -left-px w-3 h-3 border-b border-l border-[#C59D5F]/65" />
              <span className="absolute -bottom-px -right-px w-3 h-3 border-b border-r border-[#C59D5F]/65" />
            </div>

            <div className="relative z-10 max-w-md mx-auto lg:mx-0 w-full sm:p-4">
              <div className="flex items-center gap-2.5 text-[#C59D5F] mb-3">
                <BotanicalLeafIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="text-[11px] font-medium uppercase tracking-[0.22em]">
                  Park Street · Table Invitation
                </span>
              </div>

              <span className="font-script text-[2.15rem] sm:text-[2.6rem] text-[#D8B477] leading-[1.1] block">
                Welcome Gift
              </span>
              <h1
                id="claim-offer-heading"
                ref={headingRef}
                tabIndex={-1}
                className="font-display font-bold uppercase tracking-[0.09em] text-[1.85rem] sm:text-[2.5rem] leading-[1.06] text-white mt-0.5 focus:outline-none [text-wrap:balance]"
              >
                20% OFF YOUR TABLE
              </h1>

              <p className="mt-3 sm:mt-4 text-[13.5px] sm:text-[15px] leading-[1.7] text-[#E6E0D4]/82 max-w-[38ch]">
                Enjoy 20% off small plates, wood-fired dinner mains, and single-origin roastery pours on your next visit.
              </p>

              {/* Compact 1-line summary on small mobile, editorial privileges ledger on sm+ */}
              <div className="mt-5 pt-4 border-t border-[#C59D5F]/22 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#E6E0D4]/80 sm:hidden">
                <span className="text-white font-medium">20% Off Food &amp; Roastery</span>
                <span aria-hidden="true" className="text-[#C59D5F]">·</span>
                <span>Birthday Treat</span>
                <span aria-hidden="true" className="text-[#C59D5F]">·</span>
                <span>Under 20s</span>
              </div>

              <div className="hidden sm:block mt-8 pt-6 border-t border-[#C59D5F]/22 space-y-4 text-[13px]">
                <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-3.5">
                  <span className="text-[#E6E0D4]/70">
                    <span className="font-display text-[#C59D5F] mr-2 tabular-nums">01.</span>
                    Welcome Privilege
                  </span>
                  <span className="font-medium text-white tabular-nums">
                    20% Off Food &amp; Roastery
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-3.5">
                  <span className="text-[#E6E0D4]/70">
                    <span className="font-display text-[#C59D5F] mr-2 tabular-nums">02.</span>
                    Birthday Month Treat
                  </span>
                  <span className="font-medium text-white">Complimentary Dessert</span>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[#E6E0D4]/70">
                    <span className="font-display text-[#C59D5F] mr-2 tabular-nums">03.</span>
                    Express Check-In
                  </span>
                  <span className="font-medium text-white tabular-nums">Under 20 Seconds</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 hidden lg:flex items-center justify-between gap-4 pt-10 sm:px-4 text-[11.5px] text-[#E6E0D4]/68 tracking-[0.08em]">
              <span>18 Park Street, Kolkata</span>
              <span aria-hidden="true" className="h-px flex-1 max-w-[40px] bg-[#C59D5F]/35" />
              <span className="tabular-nums">Tue – Sun · 08:30 – 23:00</span>
            </div>

            <span
              aria-hidden="true"
              className="claim-stage-divider-v hidden lg:block pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-[#C59D5F]/55 via-[#C59D5F]/20 to-transparent"
            />
          </section>

          {/* LIGHT SECTION — Ivory Paper Atelier Form / Verification Flow */}
          <section
            data-surface="light"
            aria-label="Claim form"
            className="claim-stage-light lg:col-span-7 bg-[#FAF8F3] text-[var(--rosa-fg)] px-4 py-6 sm:px-10 sm:py-10 lg:px-12 lg:py-8 flex flex-col justify-center"
          >
            <div className="w-full max-w-[560px] mx-auto bg-white border border-[#E4DDD0] shadow-[0_22px_50px_rgba(26,22,18,0.06)] px-6 pt-7 pb-6 sm:px-9 sm:py-8 relative">
              {/* Subtle champagne corner architectural registration marks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-[#C59D5F]/55"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-[#C59D5F]/55"
              />

              {/* Quiet typographic step ledger (nav element preserves div:nth-of-type(1) for step wrapper) */}
              <nav
                aria-label="Guest pass progress"
                className="mb-5 pb-3.5 border-b border-[#ECE6DA] grid grid-cols-3 gap-3"
              >
                {STEP_LIST.map((item, idx) => {
                  const isActive = item.id === step;
                  const isDone = idx < currentStepIdx;
                  return (
                    <div
                      key={item.id}
                      aria-current={isActive ? 'step' : undefined}
                      className="relative pb-1.5"
                    >
                      <span
                        className={`block text-[10.5px] sm:text-[11px] uppercase tracking-[0.15em] whitespace-nowrap transition-colors duration-200 ${
                          isActive
                            ? 'text-[#262626] font-semibold'
                            : isDone
                              ? 'text-[#9F7839] font-medium'
                              : 'text-[#8C857A]'
                        }`}
                      >
                        <span className="font-display mr-1.5 tabular-nums">{item.num}.</span>
                        {item.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`absolute left-0 right-0 -bottom-[15px] h-[2px] origin-left transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          isActive
                            ? 'scale-x-100 bg-[#C59D5F]'
                            : isDone
                              ? 'scale-x-100 bg-[#C59D5F]/35'
                              : 'scale-x-0 bg-[#C59D5F]'
                        }`}
                      />
                    </div>
                  );
                })}
              </nav>

              {step === 'form' && (
                <div className="claim-step-enter">
                  <div className="mb-5">
                    <span className="font-script text-[1.8rem] sm:text-[1.95rem] text-[#B88D48] leading-[1.1] block">
                      Express Guest Pass
                    </span>
                    <h2 className="font-display font-bold uppercase tracking-[0.11em] text-[1.35rem] sm:text-[1.65rem] text-[#1D1B18] mt-0.5">
                      CLAIM YOUR 20% OFF
                    </h2>
                    <p className="mt-1 text-[13.5px] sm:text-[14px] text-[#5F5A52] leading-relaxed">
                      Enter your first name and birthday day-month below to unlock your dining pass.
                    </p>
                  </div>

                  <form
                    key={shakeEpoch > 0 ? `form-err-${shakeEpoch}` : 'form-clean'}
                    onSubmit={handleSubmit}
                    noValidate
                    className={`space-y-4 ${shakeEpoch > 0 ? 'claim-error-shake' : ''}`}
                  >
                    {/* div 1: First Name (Required) */}
                    <div>
                      <label
                        htmlFor="claim-first-name"
                        className="block text-[11px] font-semibold uppercase tracking-[0.15em] text-[#262626] mb-2"
                      >
                        First Name <span className="text-[var(--rosa-error)]">*</span>
                      </label>
                      <div className="claim-field-wrap">
                        <input
                          id="claim-first-name"
                          type="text"
                          autoComplete="given-name"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.firstName)}
                          aria-describedby={errors.firstName ? 'claim-first-name-error' : undefined}
                          value={form.firstName}
                          onChange={(e) => {
                            setForm((prev) => ({ ...prev, firstName: e.target.value }));
                            if (errors.firstName) {
                              setErrors((prev) => ({ ...prev, firstName: undefined }));
                            }
                          }}
                          placeholder="e.g. Ananya"
                          className={`w-full min-h-[48px] px-4 bg-[#FCFBF8] border text-[15px] text-[#1D1B18] placeholder:text-[#8C857A]/75 transition-colors duration-200 focus:bg-white focus:outline-none ${
                            errors.firstName
                              ? 'border-[var(--rosa-error)] bg-[var(--rosa-error-bg)]'
                              : 'border-[#DCD4C6] hover:border-[#BEB3A0] focus:border-[#C59D5F]'
                          }`}
                        />
                        <span aria-hidden="true" className="claim-field-underline" />
                      </div>
                      {errors.firstName && (
                        <p
                          id="claim-first-name-error"
                          role="alert"
                          className="mt-1.5 text-[12px] font-medium text-[var(--rosa-error)]"
                        >
                          {errors.firstName}
                        </p>
                      )}
                    </div>

                    {/* div 2: Birthday DD-MM (Required, no birth year) */}
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                        <span
                          id="claim-birthday-label"
                          className="block text-[11px] font-semibold uppercase tracking-[0.15em] text-[#262626]"
                        >
                          Birthday (DD-MM) <span className="text-[var(--rosa-error)]">*</span>
                        </span>
                        <span className="text-[12px] text-[#787166]">
                          Day &amp; month only
                        </span>
                      </div>

                      <div
                        role="group"
                        aria-labelledby="claim-birthday-label"
                        className="grid grid-cols-2 gap-3"
                      >
                        <div className="claim-field-wrap">
                          <label htmlFor="claim-birth-day" className="sr-only">
                            Birth Day (DD)
                          </label>
                          <select
                            id="claim-birth-day"
                            required
                            aria-required="true"
                            aria-invalid={Boolean(errors.birthday)}
                            value={form.birthDay}
                            onChange={(e) => {
                              setForm((prev) => ({ ...prev, birthDay: e.target.value }));
                              if (errors.birthday) {
                                setErrors((prev) => ({ ...prev, birthday: undefined }));
                              }
                            }}
                            className={`w-full min-h-[48px] pl-3.5 pr-9 appearance-none bg-[#FCFBF8] border text-[15px] text-[#1D1B18] tabular-nums transition-colors duration-200 focus:bg-white focus:outline-none cursor-pointer ${
                              errors.birthday
                                ? 'border-[var(--rosa-error)] bg-[var(--rosa-error-bg)]'
                                : 'border-[#DCD4C6] hover:border-[#BEB3A0] focus:border-[#C59D5F]'
                            }`}
                          >
                            <option value="">Day (DD)</option>
                            {DAY_OPTIONS.map((day) => (
                              <option key={day} value={day}>
                                {day}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9F7839]"
                          />
                          <span aria-hidden="true" className="claim-field-underline" />
                        </div>

                        <div className="claim-field-wrap">
                          <label htmlFor="claim-birth-month" className="sr-only">
                            Birth Month (MM)
                          </label>
                          <select
                            id="claim-birth-month"
                            required
                            aria-required="true"
                            aria-invalid={Boolean(errors.birthday)}
                            value={form.birthMonth}
                            onChange={(e) => {
                              setForm((prev) => ({ ...prev, birthMonth: e.target.value }));
                              if (errors.birthday) {
                                setErrors((prev) => ({ ...prev, birthday: undefined }));
                              }
                            }}
                            className={`w-full min-h-[48px] pl-3.5 pr-9 appearance-none bg-[#FCFBF8] border text-[15px] text-[#1D1B18] tabular-nums transition-colors duration-200 focus:bg-white focus:outline-none cursor-pointer ${
                              errors.birthday
                                ? 'border-[var(--rosa-error)] bg-[var(--rosa-error-bg)]'
                                : 'border-[#DCD4C6] hover:border-[#BEB3A0] focus:border-[#C59D5F]'
                            }`}
                          >
                            <option value="">Month (MM)</option>
                            {MONTH_OPTIONS.map((month) => (
                              <option key={month.value} value={month.value}>
                                {month.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9F7839]"
                          />
                          <span aria-hidden="true" className="claim-field-underline" />
                        </div>
                      </div>

                      {errors.birthday && (
                        <p
                          id="claim-birthday-error"
                          role="alert"
                          className="mt-1.5 text-[12px] font-medium text-[var(--rosa-error)]"
                        >
                          {errors.birthday}
                        </p>
                      )}
                    </div>

                    {/* div 3: Email (Optional) */}
                    <div>
                      <label
                        htmlFor="claim-email"
                        className="block text-[11px] font-semibold uppercase tracking-[0.15em] text-[#262626] mb-2"
                      >
                        Email{' '}
                        <span className="font-normal normal-case tracking-normal text-[#787166]">
                          (Optional)
                        </span>
                      </label>
                      <div className="claim-field-wrap">
                        <input
                          id="claim-email"
                          type="email"
                          autoComplete="email"
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={errors.email ? 'claim-email-error' : undefined}
                          value={form.email}
                          onChange={(e) => {
                            setForm((prev) => ({ ...prev, email: e.target.value }));
                            if (errors.email) {
                              setErrors((prev) => ({ ...prev, email: undefined }));
                            }
                          }}
                          placeholder="guest@example.com"
                          className={`w-full min-h-[48px] px-4 bg-[#FCFBF8] border text-[15px] text-[#1D1B18] placeholder:text-[#8C857A]/75 transition-colors duration-200 focus:bg-white focus:outline-none ${
                            errors.email
                              ? 'border-[var(--rosa-error)] bg-[var(--rosa-error-bg)]'
                              : 'border-[#DCD4C6] hover:border-[#BEB3A0] focus:border-[#C59D5F]'
                          }`}
                        />
                        <span aria-hidden="true" className="claim-field-underline" />
                      </div>
                      {errors.email && (
                        <p
                          id="claim-email-error"
                          role="alert"
                          className="mt-1.5 text-[12px] font-medium text-[var(--rosa-error)]"
                        >
                          {errors.email}
                        </p>
                      )}
                    </div>

                    {/* div 4: Bespoke Animated Brass-and-Ink Consent Seal (Required) */}
                    <div>
                      <label
                        htmlFor="claim-consent"
                        className={`rosa-consent-row group/consent relative flex items-center gap-3.5 min-h-[52px] px-4 py-3 border cursor-pointer select-none ${
                          errors.consent
                            ? 'border-[var(--rosa-error)] bg-[var(--rosa-error-bg)]'
                            : form.consent
                              ? 'border-[#C59D5F] bg-[#FAF6EE] shadow-[0_6px_18px_rgba(197,157,95,0.12)]'
                              : 'border-[#E2DACB] bg-[#FCFBF8] hover:border-[#C59D5F]/65 hover:bg-white'
                        }`}
                      >
                        <input
                          id="claim-consent"
                          type="checkbox"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.consent)}
                          aria-describedby={errors.consent ? 'claim-consent-error' : undefined}
                          checked={form.consent}
                          onChange={(e) => handleConsentChange(e.target.checked)}
                          className="peer sr-only"
                        />

                        {/* Custom tactile check seal with stroke-draw animation & brass burst ring */}
                        <span
                          aria-hidden="true"
                          className="relative inline-flex items-center justify-center w-[22px] h-[22px] shrink-0 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-[#C59D5F]"
                        >
                          {consentBurstId > 0 && (
                            <span
                              key={consentBurstId}
                              className="rosa-consent-ring pointer-events-none absolute inset-0 border border-[#C59D5F]"
                            />
                          )}
                          <span
                            className={`rosa-consent-seal relative flex items-center justify-center w-[22px] h-[22px] border ${
                              form.consent
                                ? 'bg-[#161412] border-[#C59D5F] shadow-[0_2px_8px_rgba(22,20,18,0.22)]'
                                : errors.consent
                                  ? 'bg-white border-[var(--rosa-error)]'
                                  : 'bg-white border-[#BEB3A0] group-hover/consent:border-[#C59D5F]'
                            }`}
                          >
                            <svg
                              viewBox="0 0 18 18"
                              fill="none"
                              className="w-3.5 h-3.5 text-[#EAD19B]"
                            >
                              <path
                                d="M3.5 9.5L7.2 13L14.5 5.2"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                data-checked={form.consent ? 'true' : 'false'}
                                className="rosa-consent-check-path"
                              />
                            </svg>
                          </span>
                        </span>

                        <span className="text-[13.5px] sm:text-[14px] leading-snug text-[#262626]">
                          Send me my 20% offer, birthday treat &amp; weekend specials
                        </span>
                      </label>
                      {errors.consent && (
                        <p
                          id="claim-consent-error"
                          role="alert"
                          className="mt-1.5 text-[12px] font-medium text-[var(--rosa-error)]"
                        >
                          {errors.consent}
                        </p>
                      )}
                    </div>

                    {/* div 5: Primary Architectural Luxury Submit Button */}
                    <div className="pt-1">
                      <button
                        type="submit"
                        onPointerDown={submitRipple.spawnRipple}
                        className="group rosa-tactile-btn rosa-hero-luxury-cta w-full min-h-[52px] px-7 inline-flex items-center justify-center gap-3 text-[12px] font-semibold uppercase tracking-[0.2em]"
                      >
                        <RippleLayer ripples={submitRipple.ripples} />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-[3px] border border-[#1A1A1A]/24 transition-colors duration-300 group-hover:border-[#1A1A1A]/42"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-[3px] left-[3px] w-2 h-2 border-t border-l border-[#FFF8E4]/75"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-[3px] right-[3px] w-2 h-2 border-b border-r border-[#FFF8E4]/75"
                        />
                        <span
                          aria-hidden="true"
                          className="rosa-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-85"
                        />
                        <span
                          aria-hidden="true"
                          className="relative z-10 w-1.5 h-1.5 rotate-45 border border-[#161412]/55 bg-[#FFF8E4]/80 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-[135deg]"
                        />
                        <span className="relative z-10">Claim 20% Off</span>
                        <ArrowRight
                          aria-hidden="true"
                          className="relative z-10 w-3.5 h-3.5 text-[#161412] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1"
                        />
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {step === 'waiting' && (
                <div className="claim-step-enter space-y-6">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#787166]">
                    <span className="font-semibold text-[#1D1B18]">{form.firstName.trim()}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Birthday {formattedBirthday}</span>
                    {form.email.trim() && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{form.email.trim()}</span>
                      </>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-[#9F7839] mb-2">
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                        Step 2 of 2 · WhatsApp Confirmation
                      </span>
                    </div>
                    <h2 className="font-display font-bold uppercase tracking-[0.1em] text-[1.45rem] sm:text-[1.75rem] text-[#1D1B18] [text-wrap:balance]">
                      Waiting for WhatsApp verification
                    </h2>
                    <p className="mt-2 text-[14px] leading-relaxed text-[#5F5A52]">
                      Tap confirm inside the WhatsApp prompt sent to your phone to activate your 20% dining voucher.
                    </p>
                  </div>

                  {/* Editorial Countdown Block with Circular Brass Progress Ring */}
                  <div className="bg-[#FAF8F3] border border-[#E2DACB] p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                          <svg
                            viewBox="0 0 50 50"
                            aria-hidden="true"
                            className="w-12 h-12 -rotate-90"
                          >
                            <circle
                              cx="25"
                              cy="25"
                              r={ringRadius}
                              fill="none"
                              stroke="#E5DEC9"
                              strokeWidth="2"
                            />
                            <circle
                              cx="25"
                              cy="25"
                              r={ringRadius}
                              fill="none"
                              stroke="#C59D5F"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={ringOffset}
                              className="transition-[stroke-dashoffset] duration-300 ease-out"
                            />
                          </svg>
                          <Clock className="w-4 h-4 text-[#9F7839] absolute" aria-hidden="true" />
                        </div>
                        <div>
                          <span className="block text-[11px] font-semibold uppercase tracking-[0.15em] text-[#262626]">
                            Verification Window
                          </span>
                          <span className="block text-[12px] text-[#787166]">
                            Live invitation countdown
                          </span>
                        </div>
                      </div>

                      <span
                        aria-live="polite"
                        className="font-display font-bold text-[1.65rem] text-[#1D1B18] tabular-nums"
                      >
                        {formatCountdown(secondsLeft)}
                      </span>
                    </div>

                    {/* GPU-composited scaleX progress bar */}
                    <div className="h-[2.5px] w-full bg-[#E5DEC9] overflow-hidden">
                      <div
                        className="h-full w-full bg-[#C59D5F] origin-left transition-transform duration-300 ease-out"
                        style={{ transform: `scaleX(${progressRatio})` }}
                      />
                    </div>

                    <p className="text-[13px] text-[#5F5A52]">
                      {secondsLeft > 0
                        ? 'Pending confirmation — your pass will unlock automatically once verified.'
                        : 'Verification window elapsed. Tap Reset below to restart the timer.'}
                    </p>
                  </div>

                  {/* Interactive Controls */}
                  <div className="pt-3 border-t border-[#ECE6DA] space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#787166]">
                      Verification Controls
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onPointerDown={verifyRipple.spawnRipple}
                        onClick={handleSimulateVerified}
                        className="group rosa-tactile-btn rosa-hero-luxury-cta min-h-[46px] px-6 inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap shrink-0"
                      >
                        <RippleLayer ripples={verifyRipple.ripples} />
                        <span
                          aria-hidden="true"
                          className="rosa-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-80"
                        />
                        <span className="relative z-10">Simulate Verified</span>
                        <ArrowRight
                          aria-hidden="true"
                          className="relative z-10 w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                        />
                      </button>

                      <button
                        type="button"
                        onPointerDown={resetRipple.spawnRipple}
                        onClick={handleResetVerification}
                        className="group rosa-tactile-btn inline-flex items-center gap-2 min-h-[46px] px-5 border border-[#DCD4C6] bg-white hover:border-[#262626] text-[#262626] text-[11.5px] font-medium uppercase tracking-[0.14em] whitespace-nowrap shrink-0"
                      >
                        <RippleLayer ripples={resetRipple.ripples} tone="dark" />
                        <RotateCcw
                          className="relative z-10 w-3.5 h-3.5 transition-transform duration-300 group-hover:-rotate-90"
                          aria-hidden="true"
                        />
                        <span className="relative z-10">Reset</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleStartOver}
                        className="rosa-underline-link min-h-[44px] px-2 text-[11.5px] font-medium uppercase tracking-[0.14em] text-[#787166] hover:text-[#1D1B18] transition-colors whitespace-nowrap shrink-0"
                      >
                        Edit Form
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {step === 'verified' && (
                <div className="claim-step-enter space-y-6">
                  <div className="flex items-center gap-2.5 text-[var(--rosa-success)]">
                    <span className="inline-flex items-center justify-center w-6 h-6 border border-[var(--rosa-success)]/35 bg-[var(--rosa-success-soft)] text-[var(--rosa-success)]">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span className="text-[11.5px] font-semibold uppercase tracking-[0.18em]">
                      Verified · Offer Active
                    </span>
                  </div>

                  <div>
                    <span className="font-script text-[2rem] text-[#B88D48] leading-none block">
                      Thank you, {form.firstName.trim()}
                    </span>
                    <h2 className="font-display font-bold uppercase tracking-[0.1em] text-[1.5rem] sm:text-[1.85rem] text-[#1D1B18] -mt-0.5">
                      YOUR 20% PASS IS READY
                    </h2>
                    <p className="mt-2 text-[14px] text-[#5F5A52] leading-relaxed">
                      Present this pass to your server at rosa Kolkata to redeem 20% off today&apos;s table.
                    </p>
                  </div>

                  {/* Collector Obsidian & Brushed Brass Guest Pass */}
                  <div
                    data-surface="dark"
                    className="relative overflow-hidden bg-[#141210] text-[var(--rosa-fg)] p-6 sm:p-7 border border-[#C59D5F]/45 shadow-[0_22px_48px_rgba(20,18,16,0.28)] space-y-5"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[5px] border border-[#C59D5F]/20"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[5px] left-[5px] w-2.5 h-2.5 border-t border-l border-[#EAD19B]/75"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-[5px] right-[5px] w-2.5 h-2.5 border-b border-r border-[#EAD19B]/75"
                    />

                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#C59D5F]/22 pb-5">
                      <div>
                        <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#C59D5F]">
                          Table Privilege
                        </p>
                        <p className="font-display font-bold text-[2.15rem] text-white leading-tight tabular-nums mt-0.5">
                          20% OFF
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#E6E0D4]/65 mb-1">
                          Pass Code
                        </p>
                        <button
                          type="button"
                          onPointerDown={copyRipple.spawnRipple}
                          onClick={handleCopyCode}
                          aria-label={copiedCode ? 'Pass code ROSA20 copied' : 'Copy pass code ROSA20'}
                          className="rosa-tactile-btn inline-flex items-center gap-2 px-3 py-1.5 border border-[#C59D5F]/45 bg-[#1E1A16] hover:border-[#EAD19B] text-[#EAD19B] font-display font-semibold text-[1.05rem] tracking-[0.16em] tabular-nums"
                        >
                          <RippleLayer ripples={copyRipple.ripples} />
                          <span className="relative z-10">{copiedCode ? 'COPIED' : 'ROSA20'}</span>
                          {copiedCode ? (
                            <Check className="relative z-10 w-3.5 h-3.5 text-[#EAD19B]" aria-hidden="true" />
                          ) : (
                            <Copy className="relative z-10 w-3.5 h-3.5 opacity-80" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[13px] text-[#E6E0D4]/75">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>
                          Guest: <strong className="text-white font-medium">{form.firstName.trim()}</strong>
                        </span>
                        <span aria-hidden="true" className="text-[#C59D5F]">·</span>
                        <span className="tabular-nums">
                          Birthday: <strong className="text-white font-medium">{formattedBirthday}</strong>
                        </span>
                      </div>
                      <BotanicalLeafIcon className="w-4 h-4 text-[#C59D5F]/75 shrink-0" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onPointerDown={doneRipple.spawnRipple}
                      onClick={onClose}
                      className="group rosa-tactile-btn rosa-hero-luxury-cta min-h-[46px] px-6 inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap shrink-0"
                    >
                      <RippleLayer ripples={doneRipple.ripples} />
                      <span
                        aria-hidden="true"
                        className="rosa-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-80"
                      />
                      <span className="relative z-10">Back to Menu &amp; Story</span>
                      <ArrowRight
                        aria-hidden="true"
                        className="relative z-10 w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      />
                    </button>

                    <button
                      type="button"
                      onPointerDown={resetRipple.spawnRipple}
                      onClick={handleResetVerification}
                      className="group rosa-tactile-btn inline-flex items-center gap-2 min-h-[46px] px-5 border border-[#DCD4C6] bg-white hover:border-[#262626] text-[#262626] text-[11.5px] font-medium uppercase tracking-[0.14em] whitespace-nowrap shrink-0"
                    >
                      <RippleLayer ripples={resetRipple.ripples} tone="dark" />
                      <RotateCcw
                        className="relative z-10 w-3.5 h-3.5 transition-transform duration-300 group-hover:-rotate-90"
                        aria-hidden="true"
                      />
                      <span className="relative z-10">Reset</span>
                    </button>
                  </div>
                </div>
              )}

              {/* iOS "Add to Home Screen" Tip */}
              <aside
                aria-label="iPhone Add to Home Screen Tip"
                className="mt-6 pt-4 border-t border-[#ECE6DA]"
              >
                <div className="flex items-start gap-3">
                  <div className="flex items-center gap-1 text-[#9F7839] pt-0.5 shrink-0" aria-hidden="true">
                    <Share className="w-3.5 h-3.5" />
                    <PlusSquare className="w-3.5 h-3.5" />
                  </div>
                  <div className="space-y-0.5 text-[12.5px] leading-relaxed">
                    <p className="font-semibold text-[#262626]">
                      Tip · Add to Home Screen on iPhone
                    </p>
                    <p className="text-[#6E685F]">
                      In Safari, tap Share and select <strong>Add to Home Screen</strong> so your 20% offer stays one tap away.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}
