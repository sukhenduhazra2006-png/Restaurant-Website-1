import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import {
  MENU_CATEGORIES,
  MENU_ITEMS,
  PANTRY_PRODUCTS,
  type MenuCategoryId,
} from '../data/rosaContent';
import {
  filterMenuItems,
  formatReservationSummary,
  validateReservation,
  type ReservationInput,
} from '../utils/rosaLogic';
import { BotanicalDivider } from './BotanicalOrnaments';

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

function ModalShell({
  open,
  onClose,
  titleId,
  maxWidthClass = 'max-w-3xl',
  children,
}: ModalShellProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    const focusFirst = () => {
      const container = containerRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length > 0) {
        focusables[0].focus();
      }
    };

    const timer = window.setTimeout(focusFirst, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && containerRef.current) {
        const focusables = Array.from(
          containerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 anim-modal-backdrop"
    >
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={containerRef}
        className={`relative z-10 w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto bg-white text-[#262626] shadow-2xl border border-[#ECECEC] anim-modal-card`}
      >
        {children}
      </div>
    </div>
  );
}

/* ==========================================================================
   FULL MENU MODAL
   ========================================================================== */
export function FullMenuModal({
  open,
  onClose,
  onOpenReservation,
}: {
  open: boolean;
  onClose: () => void;
  onOpenReservation: () => void;
}) {
  const [activeCategory, setActiveCategory] = useState<MenuCategoryId>('small-plates');
  const dishes = filterMenuItems(MENU_ITEMS, activeCategory);

  return (
    <ModalShell open={open} onClose={onClose} titleId="full-menu-title" maxWidthClass="max-w-4xl">
      <div className="p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 text-center pl-11">
            <span className="font-script text-[2rem] text-[#C59D5F] leading-none block">
              Seasonal Selection
            </span>
            <h3
              id="full-menu-title"
              className="font-display font-bold uppercase tracking-[0.14em] text-[1.6rem] sm:text-[2rem] text-[#262626] -mt-1"
            >
              FULL MENU
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Full Menu"
            className="flex items-center justify-center w-11 h-11 text-[#555555] hover:text-[#262626] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <BotanicalDivider className="mt-3 mb-7" />

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Menu categories"
          className="flex flex-wrap items-center justify-center gap-2 border-b border-[#ECECEC] pb-4 mb-7"
        >
          {MENU_CATEGORIES.map((category) => {
            const isSelected = activeCategory === category.id;
            return (
              <button
                key={category.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(category.id)}
                className={`min-h-[40px] px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-[#1A1A1A] text-white'
                    : 'bg-[#FAF9F6] text-[#555555] hover:text-[#262626]'
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        {/* Filtered Dish List */}
        <div key={activeCategory} role="tabpanel" className="divide-y divide-[#EFECE6]">
          {dishes.map((dish, index) => (
            <div
              key={dish.id}
              className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
            >
              <div className="space-y-1 pr-4">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h4 className="font-display font-semibold text-[1.05rem] text-[#262626]">
                    {dish.name}
                  </h4>
                  {dish.dietary && (
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#C59D5F]">
                      · {dish.dietary}
                    </span>
                  )}
                </div>
                <p
                  style={{ animationDelay: `${index * 70 + 60}ms` }}
                  className="anim-paragraph-fade text-[14px] leading-relaxed text-[#555555]"
                >
                  {dish.description}
                </p>
              </div>
              <span className="text-[14px] font-semibold text-[#262626] tabular-nums whitespace-nowrap shrink-0">
                {dish.price}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-[#ECECEC] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p
            style={{ animationDelay: '240ms' }}
            className="anim-paragraph-fade text-[13px] text-[#555555] text-center sm:text-left"
          >
            Kitchen hours: Tuesday – Sunday · Brunch 08:30–15:00 · Dinner 17:30–23:00
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReservation();
            }}
            className="rosa-underline-link text-[12px] font-semibold uppercase tracking-[0.18em] text-[#C59D5F] hover:text-[#A88246] whitespace-nowrap shrink-0"
          >
            Make a Reservation
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ==========================================================================
   RESERVATION MODAL
   ========================================================================== */
export function ReservationModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (summary: string) => void;
}) {
  const [form, setForm] = useState<ReservationInput>({
    guestName: '',
    email: '',
    date: '',
    time: '19:30',
    partySize: 2,
    notes: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ReservationInput, string>>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateReservation(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const summary = formatReservationSummary(form);
    onSuccess(summary);
    setForm({
      guestName: '',
      email: '',
      date: '',
      time: '19:30',
      partySize: 2,
      notes: '',
    });
    onClose();
  };

  return (
    <ModalShell open={open} onClose={onClose} titleId="reservation-title" maxWidthClass="max-w-xl">
      <div className="p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 text-center pl-11">
            <span className="font-script text-[2rem] text-[#C59D5F] leading-none block">
              Book a Table
            </span>
            <h3
              id="reservation-title"
              className="font-display font-bold uppercase tracking-[0.14em] text-[1.5rem] sm:text-[1.85rem] text-[#262626] -mt-1"
            >
              RESERVATIONS
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Reservation Form"
            className="flex items-center justify-center w-11 h-11 text-[#555555] hover:text-[#262626] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <BotanicalDivider className="mt-3 mb-7" />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="res-name"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#262626] font-medium mb-1.5"
              >
                Guest Name
              </label>
              <input
                id="res-name"
                type="text"
                value={form.guestName}
                onChange={(e) => setForm({ ...form, guestName: e.target.value })}
                placeholder="Ananya S."
                className="w-full min-h-[44px] px-3.5 border border-[#DCD7CE] bg-[#FAF9F6] text-[14px] text-[#262626] focus:border-[#C59D5F] focus:bg-white focus:outline-none"
              />
              {errors.guestName && (
                <p role="alert" className="mt-1 text-[12px] text-[#9E2A2B]">
                  {errors.guestName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="res-email"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#262626] font-medium mb-1.5"
              >
                Email Address
              </label>
              <input
                id="res-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="guest@example.com"
                className="w-full min-h-[44px] px-3.5 border border-[#DCD7CE] bg-[#FAF9F6] text-[14px] text-[#262626] focus:border-[#C59D5F] focus:bg-white focus:outline-none"
              />
              {errors.email && (
                <p role="alert" className="mt-1 text-[12px] text-[#9E2A2B]">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="res-date"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#262626] font-medium mb-1.5"
              >
                Date
              </label>
              <input
                id="res-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full min-h-[44px] px-3 border border-[#DCD7CE] bg-[#FAF9F6] text-[14px] text-[#262626] tabular-nums focus:border-[#C59D5F] focus:bg-white focus:outline-none"
              />
              {errors.date && (
                <p role="alert" className="mt-1 text-[12px] text-[#9E2A2B]">
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="res-time"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#262626] font-medium mb-1.5"
              >
                Seating Time
              </label>
              <select
                id="res-time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full min-h-[44px] px-3 border border-[#DCD7CE] bg-[#FAF9F6] text-[14px] text-[#262626] tabular-nums focus:border-[#C59D5F] focus:bg-white focus:outline-none"
              >
                <option value="12:00">12:00 · Brunch</option>
                <option value="14:00">14:00 · Afternoon</option>
                <option value="18:00">18:00 · Early Dinner</option>
                <option value="19:30">19:30 · Dinner</option>
                <option value="20:30">20:30 · Late Seating</option>
              </select>
              {errors.time && (
                <p role="alert" className="mt-1 text-[12px] text-[#9E2A2B]">
                  {errors.time}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="res-party"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#262626] font-medium mb-1.5"
              >
                Party Size
              </label>
              <select
                id="res-party"
                value={form.partySize}
                onChange={(e) => setForm({ ...form, partySize: Number(e.target.value) })}
                className="w-full min-h-[44px] px-3 border border-[#DCD7CE] bg-[#FAF9F6] text-[14px] text-[#262626] tabular-nums focus:border-[#C59D5F] focus:bg-white focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
              {errors.partySize && (
                <p role="alert" className="mt-1 text-[12px] text-[#9E2A2B]">
                  {errors.partySize}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="res-notes"
              className="block text-[11px] uppercase tracking-[0.14em] text-[#262626] font-medium mb-1.5"
            >
              Dietary or Seating Notes (Optional)
            </label>
            <textarea
              id="res-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Garden courtyard, window table, or dietary preferences"
              className="w-full px-3.5 py-2.5 border border-[#DCD7CE] bg-[#FAF9F6] text-[14px] text-[#262626] focus:border-[#C59D5F] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 text-[12px] uppercase tracking-[0.14em] text-[#555555] hover:text-[#262626] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-7 bg-[#1A1A1A] hover:bg-[#C59D5F] text-white text-[12px] font-medium uppercase tracking-[0.18em] transition-colors"
            >
              Confirm Table
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

/* ==========================================================================
   OUR STORY MODAL ("Learn About Us")
   ========================================================================== */
export function StoryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <ModalShell open={open} onClose={onClose} titleId="story-modal-title" maxWidthClass="max-w-2xl">
      <div className="p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 text-center pl-11">
            <span className="font-script text-[2rem] text-[#C59D5F] leading-none block">
              Since 2014
            </span>
            <h3
              id="story-modal-title"
              className="font-display font-bold uppercase tracking-[0.14em] text-[1.5rem] sm:text-[1.85rem] text-[#262626] -mt-1"
            >
              THE ROSA HOUSE
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Our Story"
            className="flex items-center justify-center w-11 h-11 text-[#555555] hover:text-[#262626] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <BotanicalDivider className="mt-3 mb-6" />

        <div className="space-y-4 text-[15px] leading-[1.8] text-[#555555]">
          <p style={{ animationDelay: '40ms' }} className="anim-paragraph-fade">
            Set just off Park Street in Taltala, <strong className="text-[#262626]">rosa</strong> began in 2014 as a morning roastery and sourdough bakery before expanding into a candlelit evening dining room.
          </p>
          <p style={{ animationDelay: '100ms' }} className="anim-paragraph-fade">
            Every loaf is naturally fermented for thirty-six hours using stone-milled grain, while our small-batch coffee beans are sourced directly from hillside growers in Chikmagalur and Araku and roasted in-house twice weekly.
          </p>
          <p style={{ animationDelay: '160ms' }} className="anim-paragraph-fade">
            After sunset, our kitchen shifts toward wood-fired small plates, bright Gondhoraj citrus, and seasonal coastal seafood meant to be shared slowly over low light and unhurried conversation.
          </p>
        </div>

        <div className="mt-7 pt-5 border-t border-[#ECECEC] grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div>
            <p className="font-display font-bold text-[1.15rem] text-[#262626] tabular-nums">36 hrs</p>
            <p className="text-[12px] text-[#555555]">Wild Sourdough Fermentation</p>
          </div>
          <div>
            <p className="font-display font-bold text-[1.15rem] text-[#262626]">Chikmagalur</p>
            <p className="text-[12px] text-[#555555]">Direct-Trade Estate Roasts</p>
          </div>
          <div>
            <p className="font-display font-bold text-[1.15rem] text-[#262626] tabular-nums">Est. 2014</p>
            <p className="text-[12px] text-[#555555]">18 Park Street, Kolkata</p>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

/* ==========================================================================
   ONLINE STORE MODAL ("Online Store")
   ========================================================================== */
export function StoreModal({
  open,
  onClose,
  quantities,
  onUpdateQty,
  onCheckout,
}: {
  open: boolean;
  onClose: () => void;
  quantities: Record<string, number>;
  onUpdateQty: (id: string, delta: number) => void;
  onCheckout: (totalInr: number, count: number) => void;
}) {
  const totalCount = PANTRY_PRODUCTS.reduce((acc, p) => acc + (quantities[p.id] || 0), 0);
  const totalPrice = PANTRY_PRODUCTS.reduce(
    (acc, p) => acc + p.price * (quantities[p.id] || 0),
    0
  );

  return (
    <ModalShell open={open} onClose={onClose} titleId="store-modal-title" maxWidthClass="max-w-2xl">
      <div className="p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 text-center pl-11">
            <span className="font-script text-[2rem] text-[#C59D5F] leading-none block">
              Roastery &amp; Pantry
            </span>
            <h3
              id="store-modal-title"
              className="font-display font-bold uppercase tracking-[0.14em] text-[1.5rem] sm:text-[1.85rem] text-[#262626] -mt-1"
            >
              ONLINE STORE
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Online Store"
            className="flex items-center justify-center w-11 h-11 text-[#555555] hover:text-[#262626] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <BotanicalDivider className="mt-3 mb-6" />

        <div className="divide-y divide-[#EFECE6]">
          {PANTRY_PRODUCTS.map((product) => {
            const qty = quantities[product.id] || 0;
            return (
              <div
                key={product.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h4 className="font-display font-semibold text-[1.05rem] text-[#262626]">
                      {product.name}
                    </h4>
                    <span className="text-[11px] uppercase tracking-[0.12em] text-[#C59D5F]">
                      · {product.weight}
                    </span>
                  </div>
                  <p
                    style={{ animationDelay: '80ms' }}
                    className="anim-paragraph-fade text-[13px] text-[#555555]"
                  >
                    {product.origin} — {product.notes}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <span className="text-[14px] font-semibold text-[#262626] tabular-nums">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  <div className="flex items-center border border-[#DCD7CE]">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product.id, -1)}
                      aria-label={`Decrease quantity of ${product.name}`}
                      className="w-9 h-9 flex items-center justify-center text-[#555555] hover:text-[#262626] hover:bg-[#FAF9F6]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-[13px] font-medium tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product.id, 1)}
                      aria-label={`Increase quantity of ${product.name}`}
                      className="w-9 h-9 flex items-center justify-center text-[#555555] hover:text-[#262626] hover:bg-[#FAF9F6]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-7 pt-5 border-t border-[#ECECEC] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-[14px] text-[#262626]">
            <span>Pantry Bag ({totalCount}): </span>
            <strong className="tabular-nums">₹{totalPrice.toLocaleString('en-IN')}</strong>
          </div>
          <button
            type="button"
            disabled={totalCount === 0}
            onClick={() => {
              onCheckout(totalPrice, totalCount);
              onClose();
            }}
            className="min-h-[44px] px-7 bg-[#1A1A1A] hover:bg-[#C59D5F] disabled:opacity-40 disabled:cursor-not-allowed text-white text-[12px] font-medium uppercase tracking-[0.18em] transition-colors"
          >
            Reserve Pantry Pickup
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
