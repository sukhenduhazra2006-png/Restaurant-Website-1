import type { DishItem, MenuCategoryId } from '../data/rosaContent';

export interface ReservationInput {
  guestName: string;
  email: string;
  date: string;
  time: string;
  partySize: number;
  notes?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ReservationInput, string>>;
}

export interface ScrollSectionSnapshot {
  id: 'hero-story' | 'blend-culinary' | 'menu-testimonials';
  dotIndex: 0 | 1 | 2;
  tone: 'light-dots' | 'dark-dots';
  scrolledHeader: boolean;
}

/**
 * Filters menu items by selected category tab.
 */
export function filterMenuItems(
  items: readonly DishItem[],
  category: MenuCategoryId
): DishItem[] {
  return items.filter((item) => item.category === category);
}

/**
 * Validates reservation request fields without silently substituting defaults.
 */
export function validateReservation(input: ReservationInput): ValidationResult {
  const errors: Partial<Record<keyof ReservationInput, string>> = {};

  if (!input.guestName.trim() || input.guestName.trim().length < 2) {
    errors.guestName = 'Please enter a guest name (at least 2 characters).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.date.trim()) {
    errors.date = 'Please choose a dining date.';
  }

  if (!input.time.trim()) {
    errors.time = 'Please choose a preferred seating time.';
  }

  if (!Number.isInteger(input.partySize) || input.partySize < 1 || input.partySize > 12) {
    errors.partySize = 'Party size must be between 1 and 12 guests.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Formats a concise human-readable confirmation summary for toast display.
 */
export function formatReservationSummary(input: ReservationInput): string {
  const guestLabel = input.partySize === 1 ? '1 guest' : `${input.partySize} guests`;
  return `Table confirmed for ${input.guestName.trim()} (${guestLabel}) on ${input.date} at ${input.time}.`;
}

/**
 * Validates footer newsletter email input.
 */
export function validateNewsletterEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Computes scroll-driven header state, active 3-dot index, and dot contrast tone
 * based on which section band currently occupies the viewport midpoint.
 */
export function computeScrollState(params: {
  scrollY: number;
  viewportHeight: number;
  bands: Array<{
    top: number;
    bottom: number;
    dotIndex: 0 | 1 | 2;
    id: ScrollSectionSnapshot['id'];
    isDark: boolean;
  }>;
}): ScrollSectionSnapshot {
  const { scrollY, viewportHeight, bands } = params;
  const scrolledHeader = scrollY > 80;
  const probeY = viewportHeight * 0.5;

  let active = bands[0];
  for (const band of bands) {
    if (probeY >= band.top && probeY <= band.bottom) {
      active = band;
      break;
    }
  }

  if (!active) {
    return {
      id: 'hero-story',
      dotIndex: 0,
      tone: 'light-dots',
      scrolledHeader,
    };
  }

  return {
    id: active.id,
    dotIndex: active.dotIndex,
    tone: active.isDark ? 'light-dots' : 'dark-dots',
    scrolledHeader,
  };
}

/**
 * Computes parallax vertical offset while honoring reduced motion and scaling speed by viewport width.
 */
export function computeParallaxOffset(params: {
  elementCenterOffset: number;
  viewportWidth: number;
  reducedMotion: boolean;
  speed?: number;
}): number {
  const { elementCenterOffset, viewportWidth, reducedMotion, speed = 0.25 } = params;
  if (reducedMotion) {
    return 0;
  }
  let responsiveSpeed = speed;
  if (viewportWidth < 768) {
    responsiveSpeed = Math.min(speed, 0.14);
  } else if (viewportWidth <= 1024) {
    responsiveSpeed = Math.min(speed, 0.18);
  }
  return Math.round(elementCenterOffset * responsiveSpeed * 100) / 100;
}

/**
 * Interpolates continuous chapter progress in [0, anchors.length - 1] from scrollY.
 */
export function computeChapterScrollProgress(scrollY: number, anchors: readonly number[]): number {
  if (anchors.length <= 1) return 0;
  if (scrollY <= anchors[0]) return 0;
  const lastIndex = anchors.length - 1;
  if (scrollY >= anchors[lastIndex]) return lastIndex;

  for (let i = 0; i < lastIndex; i++) {
    const start = anchors[i];
    const end = anchors[i + 1];
    if (scrollY >= start && scrollY <= end) {
      const span = end - start;
      if (span <= 0) return i;
      return i + (scrollY - start) / span;
    }
  }
  return 0;
}

/**
 * Computes dot visibility: active = 1, two adjacent = 0.5, all others = 0.
 */
export function computeChapterNodeOpacity(nodeIndex: number, scrollProgress: number): number {
  const dist = Math.abs(nodeIndex - scrollProgress);
  if (dist <= 1) {
    return Number((1 - 0.5 * dist).toFixed(3));
  }
  if (dist < 2) {
    return Number((0.5 * (2 - dist)).toFixed(3));
  }
  return 0;
}

/**
 * Smooth cubic ease-in-out curve for weighted, unhurried editorial scrolling.
 */
export function easeInOutCubic(progress: number): number {
  const t = Math.min(1, Math.max(0, progress));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Computes a slower, distance-scaled scroll duration (ms) for notch navigation buttons.
 */
export function computeSmoothScrollDuration(distancePx: number): number {
  const absDistance = Math.abs(distancePx);
  if (absDistance <= 1) {
    return 0;
  }
  return Math.round(Math.min(2600, Math.max(1150, 900 + absDistance * 0.35)));
}

/**
 * Computes the interpolated scrollY position at a normalized elapsed progress [0, 1].
 */
export function interpolateScrollPosition(params: {
  startY: number;
  targetY: number;
  progress: number;
}): number {
  const { startY, targetY, progress } = params;
  const eased = easeInOutCubic(progress);
  return startY + (targetY - startY) * eased;
}

export interface ClaimOfferInput {
  firstName: string;
  birthDay: string;
  birthMonth: string;
  email: string;
  consent: boolean;
}

export interface ClaimValidationResult {
  valid: boolean;
  errors: Partial<Record<'firstName' | 'birthday' | 'email' | 'consent', string>>;
}

const MAX_DAYS_BY_MONTH: Record<number, number> = {
  1: 31,
  2: 29,
  3: 31,
  4: 30,
  5: 31,
  6: 30,
  7: 31,
  8: 31,
  9: 30,
  10: 31,
  11: 30,
  12: 31,
};

/**
 * Validates a DD and MM pair without requiring a birth year.
 */
export function isValidDayMonth(dayStr: string, monthStr: string): boolean {
  if (!/^\d{2}$/.test(dayStr) || !/^\d{2}$/.test(monthStr)) {
    return false;
  }
  const day = Number(dayStr);
  const month = Number(monthStr);
  const maxDay = MAX_DAYS_BY_MONTH[month];
  if (!maxDay) {
    return false;
  }
  return day >= 1 && day <= maxDay;
}

/**
 * Formats DD and MM values as DD-MM.
 */
export function formatBirthdayDdMm(dayStr: string, monthStr: string): string {
  return `${dayStr.padStart(2, '0')}-${monthStr.padStart(2, '0')}`;
}

/**
 * Validates the 20% offer claim form fields.
 */
export function validateClaimOffer(input: ClaimOfferInput): ClaimValidationResult {
  const errors: ClaimValidationResult['errors'] = {};
  const trimmedName = input.firstName.trim();

  if (!trimmedName || trimmedName.length < 2) {
    errors.firstName = 'Please enter your first name (at least 2 characters).';
  }

  if (!input.birthDay || !input.birthMonth) {
    errors.birthday = 'Please select your birth day and month (DD-MM).';
  } else if (!isValidDayMonth(input.birthDay, input.birthMonth)) {
    errors.birthday = 'That day and month combination is not a valid calendar date.';
  }

  const trimmedEmail = input.email.trim();
  if (trimmedEmail.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address or leave it blank.';
  }

  if (!input.consent) {
    errors.consent = 'Please confirm consent to receive your 20% offer and specials.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Formats remaining countdown seconds as MM:SS.
 */
export function formatCountdown(secondsRemaining: number): string {
  const safe = Math.max(0, Math.floor(secondsRemaining));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface DirectionalMotionVector {
  vx: number;
  vy: number;
  ox?: number;
  oy?: number;
  baseScale?: number;
  scaleRange?: number;
  mobileXFactor?: number;
  mobileYFactor?: number;
}

/**
 * Computes clamped section scroll progress in [-1.25, 1.25] relative to viewport center.
 * Positive when below viewport center (entering from bottom), 0 at center, negative above.
 */
export function computeSectionScrollProgress(params: {
  sectionTop: number;
  sectionHeight: number;
  viewportHeight: number;
}): number {
  const { sectionTop, sectionHeight, viewportHeight } = params;
  if (viewportHeight <= 0) return 0;
  const sectionCenter = sectionTop + sectionHeight * 0.5;
  const viewportCenter = viewportHeight * 0.5;
  const span = Math.max(viewportHeight * 0.55, 280);
  const raw = (sectionCenter - viewportCenter) / span;
  return Math.max(-1.25, Math.min(1.25, Number(raw.toFixed(4))));
}

/**
 * Computes multi-directional scroll-driven CSS transform offsets and scale for an element.
 */
export function computeDirectionalScrollMotion(params: {
  progress: number;
  viewportWidth: number;
  reducedMotion: boolean;
  vector: DirectionalMotionVector;
}): { x: number; y: number; scale: number } {
  const { progress, viewportWidth, reducedMotion, vector } = params;
  const baseScale = vector.baseScale ?? 1;

  if (reducedMotion) {
    return { x: 0, y: 0, scale: 1 };
  }

  let xFactor = 1;
  let yFactor = 1;
  if (viewportWidth < 768) {
    xFactor = vector.mobileXFactor ?? 0.42;
    yFactor = vector.mobileYFactor ?? 0.55;
  } else if (viewportWidth < 1024) {
    xFactor = 0.72;
    yFactor = 0.78;
  }

  const absProgress = Math.abs(progress);
  const rawX = progress * vector.vx + absProgress * (vector.ox ?? 0);
  const rawY = progress * vector.vy + absProgress * (vector.oy ?? 0);

  const x = Math.round(rawX * xFactor * 100) / 100 || 0;
  const y = Math.round(rawY * yFactor * 100) / 100 || 0;
  const scaleDelta = (vector.scaleRange ?? 0) * absProgress;
  const scale = Math.round((baseScale + scaleDelta) * 1000) / 1000;

  return { x, y, scale };
}

export interface SectionToggleRect {
  selector: string;
  top: number;
  bottom: number;
  height: number;
}

export interface SectionToggleDecision {
  targetIndex: number;
  targetSelector: string;
  targetY: number;
}

/**
 * Resolves the next or previous section scroll target when toggling sections on scroll.
 * Returns null if the user should continue scrolling within a tall section or is already at the boundary.
 */
export function resolveSectionToggleTarget(params: {
  sections: readonly SectionToggleRect[];
  currentScrollY: number;
  maxScrollY: number;
  viewportHeight: number;
  headerOffset: number;
  direction: 1 | -1;
}): SectionToggleDecision | null {
  const { sections, currentScrollY, maxScrollY, viewportHeight, headerOffset, direction } = params;
  if (sections.length === 0 || viewportHeight <= 0) {
    return null;
  }

  const probeY = viewportHeight * 0.5;
  const lastIndex = sections.length - 1;
  const edgeTolerance = 48;

  const computeTargetY = (index: number): number => {
    if (index <= 0) return 0;
    if (index >= lastIndex) return Math.max(0, Math.round(maxScrollY));

    const sec = sections[index];
    const docTop = currentScrollY + sec.top;
    const availableHeight = Math.max(200, viewportHeight - headerOffset);

    let desiredTop: number;
    if (sec.height <= availableHeight - 16) {
      desiredTop = docTop - headerOffset - (availableHeight - sec.height) / 2;
    } else if (sec.height <= viewportHeight - 16) {
      desiredTop = docTop - Math.max(16, (viewportHeight - sec.height) / 2);
    } else {
      desiredTop = docTop - headerOffset;
    }

    return Math.round(Math.max(0, Math.min(maxScrollY, desiredTop)));
  };

  // Explicit boundary shortcuts at top and bottom of document
  if (currentScrollY <= 4 && direction === -1) {
    return null;
  }
  if (currentScrollY >= maxScrollY - 4 && direction === 1) {
    return null;
  }

  // Find active section containing the viewport midpoint
  let activeIndex = -1;
  for (let i = 0; i < sections.length; i++) {
    if (probeY >= sections[i].top && probeY <= sections[i].bottom) {
      activeIndex = i;
      break;
    }
  }

  // If midpoint lies in a gap between sections (e.g. decorative divider banner), step toward the gap neighbor
  if (activeIndex === -1) {
    if (probeY < sections[0].top) {
      if (direction === -1) return null;
      return {
        targetIndex: 0,
        targetSelector: sections[0].selector,
        targetY: computeTargetY(0),
      };
    }

    for (let i = 0; i < lastIndex; i++) {
      if (probeY > sections[i].bottom && probeY < sections[i + 1].top) {
        const targetIndex = direction === 1 ? i + 1 : i;
        return {
          targetIndex,
          targetSelector: sections[targetIndex].selector,
          targetY: computeTargetY(targetIndex),
        };
      }
    }

    if (direction === 1) return null;
    return {
      targetIndex: lastIndex,
      targetSelector: sections[lastIndex].selector,
      targetY: computeTargetY(lastIndex),
    };
  }

  const active = sections[activeIndex];

  // Respect tall sections (e.g., stacked mobile layouts taller than viewport) before toggling past them
  if (direction === 1 && active.bottom > viewportHeight + edgeTolerance) {
    return null;
  }
  if (direction === -1 && active.top < headerOffset - edgeTolerance && activeIndex > 0) {
    return null;
  }

  const targetIndex = activeIndex + direction;
  if (targetIndex < 0 || targetIndex > lastIndex) {
    return null;
  }

  return {
    targetIndex,
    targetSelector: sections[targetIndex].selector,
    targetY: computeTargetY(targetIndex),
  };
}

/**
 * Smooth deceleration curve for auto-scroll triggered right after user release.
 * Continues immediate motion from release velocity without an ease-in pause.
 */
export function easeOutCubic(progress: number): number {
  const t = Math.min(1, Math.max(0, progress));
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Computes a responsive distance-scaled glide duration (ms) after scroll/touch release.
 */
export function computeReleaseScrollDuration(distancePx: number): number {
  const absDistance = Math.abs(distancePx);
  if (absDistance <= 1) return 0;
  return Math.round(Math.min(680, Math.max(300, 260 + absDistance * 0.55)));
}

/**
 * Determines which section index is currently active for the given scroll position.
 */
export function findCurrentSectionIndex(params: {
  sections: readonly SectionToggleRect[];
  currentScrollY: number;
  maxScrollY: number;
  viewportHeight: number;
}): number {
  const { sections, currentScrollY, maxScrollY, viewportHeight } = params;
  if (sections.length === 0) return 0;
  const lastIndex = sections.length - 1;

  if (currentScrollY <= 8) return 0;
  if (currentScrollY >= maxScrollY - 12) return lastIndex;

  const probeY = viewportHeight * 0.5;
  for (let i = 0; i < sections.length; i++) {
    if (probeY >= sections[i].top && probeY <= sections[i].bottom) {
      return i;
    }
  }

  let closestIndex = 0;
  let closestDist = Infinity;
  for (let i = 0; i < sections.length; i++) {
    const center = (sections[i].top + sections[i].bottom) * 0.5;
    const dist = Math.abs(center - probeY);
    if (dist < closestDist) {
      closestDist = dist;
      closestIndex = i;
    }
  }
  return closestIndex;
}

/**
 * Resolves the target section to glide to from the user's release position after a wheel or touch gesture.
 * Ensures back-scrolling reliably returns to the previous section without skipping or reversing direction.
 */
export function resolveReleaseAutoScrollTarget(params: {
  sections: readonly SectionToggleRect[];
  startIndex: number;
  startScrollY: number;
  currentScrollY: number;
  maxScrollY: number;
  viewportHeight: number;
  headerOffset: number;
  minIntentPx?: number;
  fallbackDeltaPx?: number;
}): SectionToggleDecision | null {
  const {
    sections,
    startIndex,
    startScrollY,
    currentScrollY,
    maxScrollY,
    viewportHeight,
    headerOffset,
    minIntentPx = 14,
    fallbackDeltaPx = 0,
  } = params;

  if (sections.length === 0 || viewportHeight <= 0) {
    return null;
  }

  const rawDelta = currentScrollY - startScrollY;
  const netDelta =
    Math.abs(rawDelta) >= minIntentPx ? rawDelta : fallbackDeltaPx;

  if (Math.abs(netDelta) < minIntentPx) {
    return null;
  }

  const direction: 1 | -1 = netDelta > 0 ? 1 : -1;
  const lastIndex = sections.length - 1;
  const clampedStart = Math.max(0, Math.min(lastIndex, startIndex));

  if (currentScrollY <= 2 && direction === -1) return null;
  if (currentScrollY >= maxScrollY - 2 && direction === 1) return null;

  const computeTargetY = (index: number): number => {
    if (index <= 0) return 0;
    if (index >= lastIndex) return Math.max(0, Math.round(maxScrollY));

    const sec = sections[index];
    const docTop = currentScrollY + sec.top;
    const availableHeight = Math.max(200, viewportHeight - headerOffset);

    let desiredTop: number;
    if (sec.height <= availableHeight - 16) {
      desiredTop = docTop - headerOffset - (availableHeight - sec.height) / 2;
    } else if (sec.height <= viewportHeight - 16) {
      desiredTop = docTop - Math.max(16, (viewportHeight - sec.height) / 2);
    } else {
      desiredTop = docTop - headerOffset;
    }

    return Math.round(Math.max(0, Math.min(maxScrollY, desiredTop)));
  };

  const startSec = sections[clampedStart];
  const isTallSection = startSec.height > viewportHeight + 96;

  // On tall stacked mobile sections, allow reading inside the section before toggling past its edge,
  // while keeping back-scroll responsive from the footer and upper section edges.
  if (isTallSection) {
    if (direction === 1 && startSec.bottom > viewportHeight + 72) {
      return null;
    }
    if (direction === -1) {
      const backHoldThreshold = clampedStart === lastIndex ? -120 : headerOffset - 96;
      if (startSec.top < backHoldThreshold && clampedStart > 0) {
        return null;
      }
    }
  }

  const probeY = viewportHeight * 0.5;
  let releaseIndex = -1;
  for (let i = 0; i < sections.length; i++) {
    if (probeY >= sections[i].top && probeY <= sections[i].bottom) {
      releaseIndex = i;
      break;
    }
  }

  let targetIndex: number;

  if (direction === 1) {
    if (releaseIndex > clampedStart) {
      targetIndex = releaseIndex;
    } else {
      targetIndex = Math.min(lastIndex, clampedStart + 1);
    }

    let targetY = computeTargetY(targetIndex);
    if (
      targetY < currentScrollY - 36 &&
      targetIndex < lastIndex &&
      sections[targetIndex].top < headerOffset
    ) {
      targetIndex = Math.min(lastIndex, targetIndex + 1);
      targetY = computeTargetY(targetIndex);
    }

    if (Math.abs(targetY - currentScrollY) <= 4 && targetIndex === clampedStart) {
      return null;
    }

    return {
      targetIndex,
      targetSelector: sections[targetIndex].selector,
      targetY,
    };
  }

  // Back scroll (direction === -1)
  if (releaseIndex >= 0 && releaseIndex < clampedStart) {
    targetIndex = releaseIndex;
  } else if (releaseIndex === -1) {
    let neighborUpper = -1;
    for (let i = 0; i < lastIndex; i++) {
      if (probeY > sections[i].bottom && probeY < sections[i + 1].top) {
        neighborUpper = i;
        break;
      }
    }
    targetIndex =
      neighborUpper >= 0 && neighborUpper < clampedStart
        ? neighborUpper
        : Math.max(0, clampedStart - 1);
  } else {
    targetIndex = Math.max(0, clampedStart - 1);
  }

  let targetY = computeTargetY(targetIndex);
  if (
    targetY > currentScrollY + 36 &&
    targetIndex > 0 &&
    sections[targetIndex].bottom > viewportHeight
  ) {
    targetIndex = Math.max(0, targetIndex - 1);
    targetY = computeTargetY(targetIndex);
  }

  if (Math.abs(targetY - currentScrollY) <= 4 && targetIndex === clampedStart) {
    return null;
  }

  return {
    targetIndex,
    targetSelector: sections[targetIndex].selector,
    targetY,
  };
}

export interface Hero3DDepthResult {
  bgY: number;
  bgScale: number;
  bgRotateX: number;
  fgY: number;
  fgScale: number;
  fgRotateX: number;
  fgOpacity: number;
  scrimOpacity: number;
}

/**
 * Computes scroll-driven multi-plane 3D depth transforms for the Hero section.
 * Separates foreground typography from background dining imagery along Z, Y, and pitch axes.
 */
export function computeHero3DDepth(params: {
  scrollY: number;
  heroHeight: number;
  viewportWidth: number;
  reducedMotion: boolean;
}): Hero3DDepthResult {
  const { scrollY, heroHeight, viewportWidth, reducedMotion } = params;

  if (reducedMotion || heroHeight <= 0) {
    return {
      bgY: 0,
      bgScale: 1.04,
      bgRotateX: 0,
      fgY: 0,
      fgScale: 1,
      fgRotateX: 0,
      fgOpacity: 1,
      scrimOpacity: 0.9,
    };
  }

  const isMobile = viewportWidth < 768;
  const clampedScroll = Math.min(Math.max(scrollY, 0), heroHeight);
  const progress = clampedScroll / heroHeight;

  const bgLagRate = isMobile ? 0.3 : 0.4;
  const bgY = Number((clampedScroll * bgLagRate).toFixed(2));
  const bgScale = Number((1.05 + progress * (isMobile ? 0.14 : 0.21)).toFixed(4));
  const bgRotateX = Number((progress * (isMobile ? -3.2 : -4.8)).toFixed(3));

  const fgLift = isMobile ? -60 : -96;
  const fgY = Number((progress * fgLift).toFixed(2));
  const fgScale = Number((1 + progress * (isMobile ? 0.07 : 0.11)).toFixed(4));
  const fgRotateX = Number((progress * (isMobile ? 5.2 : 7.8)).toFixed(3));
  const fgOpacity = Number(Math.max(0, 1 - progress / 0.8).toFixed(3));
  const scrimOpacity = Number(Math.min(1, 0.84 + progress * 0.16).toFixed(3));

  return {
    bgY,
    bgScale,
    bgRotateX,
    fgY,
    fgScale,
    fgRotateX,
    fgOpacity,
    scrimOpacity,
  };
}

export interface Banner3DDepthResult {
  bgY: number;
  bgScale: number;
  bgRotateX: number;
  scrimShiftY: number;
  scrimOpacity: number;
  fgY: number;
  fgScale: number;
  fgRotateX: number;
  fgOpacity: number;
}

/**
 * Computes scroll-driven 3D depth transforms for ParallaxBanner sections (#blend, #pantry).
 */
export function computeBanner3DDepth(params: {
  elementCenterOffset: number;
  viewportHeight: number;
  viewportWidth: number;
  reducedMotion: boolean;
  speed?: number;
}): Banner3DDepthResult {
  const {
    elementCenterOffset,
    viewportHeight,
    viewportWidth,
    reducedMotion,
    speed = 0.44,
  } = params;

  if (reducedMotion || viewportHeight <= 0) {
    return {
      bgY: 0,
      bgScale: 1.12,
      bgRotateX: 0,
      scrimShiftY: 0,
      scrimOpacity: 0.9,
      fgY: 0,
      fgScale: 1,
      fgRotateX: 0,
      fgOpacity: 1,
    };
  }

  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth <= 1024;

  const span = Math.max(viewportHeight * 0.85, 1);
  const norm = Math.max(-1, Math.min(1, elementCenterOffset / span));
  const absNorm = Math.abs(norm);

  const effectiveSpeed = isMobile
    ? Math.max(speed * 0.68, 0.3)
    : isTablet
      ? Math.max(speed * 0.82, 0.36)
      : Math.max(speed, 0.44);
  const maxTravel = isMobile ? 105 : 150;

  const rawBgY = -elementCenterOffset * effectiveSpeed;
  const bgY = Number(Math.max(-maxTravel, Math.min(maxTravel, rawBgY)).toFixed(2));

  // Sweep scale from 1.08 entering viewport to ~1.26 exiting (1.17 at dead center)
  const zoomSweep = ((1 - norm) * 0.5) * (isMobile ? 0.14 : 0.18);
  const bgScale = Number((1.08 + zoomSweep).toFixed(4));
  const bgRotateX = Number((norm * (isMobile ? 5.2 : 7.5)).toFixed(3));

  const scrimShiftY = Number((-norm * (isMobile ? 26 : 42)).toFixed(2));
  const scrimOpacity = Number(Math.min(1, 0.84 + absNorm * 0.16).toFixed(3));

  const fgY = Number((-norm * (isMobile ? 30 : 52)).toFixed(2));
  const fgScale = Number(
    ((isMobile ? 0.95 : 0.93) + (1 - absNorm) * (isMobile ? 0.07 : 0.1)).toFixed(4)
  );
  const fgRotateX = Number((-norm * (isMobile ? 5.5 : 8.5)).toFixed(3));
  const fgOpacity = Number(
    Math.max(0.65, Math.min(1, 1 - Math.pow(absNorm, 2.4) * 0.35)).toFixed(3)
  );

  return {
    bgY,
    bgScale,
    bgRotateX,
    scrimShiftY,
    scrimOpacity,
    fgY,
    fgScale,
    fgRotateX,
    fgOpacity,
  };
}

/**
 * Determines whether section auto-scroll should engage for a given input source.
 * Touch scrolling is always left completely native with auto-scroll disabled.
 */
export function shouldEnableAutoScrollForInput(params: {
  inputSource: 'wheel' | 'touch' | 'keyboard';
  touchActive: boolean;
  msSinceLastTouch: number;
  touchCooldownMs?: number;
}): boolean {
  const { inputSource, touchActive, msSinceLastTouch, touchCooldownMs = 750 } = params;
  if (inputSource === 'touch') {
    return false;
  }
  if (touchActive || msSinceLastTouch < touchCooldownMs) {
    return false;
  }
  return true;
}

/**
 * Computes smooth scroll-driven fade-in and fade-out opacity in [minOpacity, 1]
 * based on normalized section scroll progress.
 */
export function computeScrollFadeOpacity(params: {
  progress: number;
  reducedMotion: boolean;
  fadeStart?: number;
  fadeEnd?: number;
  minOpacity?: number;
  staggerOffset?: number;
}): number {
  const {
    progress,
    reducedMotion,
    fadeStart = 0.48,
    fadeEnd = 1.18,
    minOpacity = 0.06,
    staggerOffset = 0,
  } = params;

  if (reducedMotion) {
    return 1;
  }

  const start = Math.max(0.2, fadeStart - staggerOffset);
  const end = Math.max(start + 0.2, fadeEnd - staggerOffset * 0.4);
  const absProgress = Math.abs(progress);

  if (absProgress <= start) {
    return 1;
  }
  if (absProgress >= end) {
    return minOpacity;
  }

  const t = (absProgress - start) / (end - start);
  const smoothstep = t * t * (3 - 2 * t);
  const opacity = 1 - smoothstep * (1 - minOpacity);
  return Math.round(opacity * 1000) / 1000;
}


