import { useEffect } from 'react';
import {
  computeReleaseScrollDuration,
  easeOutCubic,
  findCurrentSectionIndex,
  resolveReleaseAutoScrollTarget,
  resolveSectionToggleTarget,
  shouldEnableAutoScrollForInput,
  type SectionToggleRect,
} from './rosaLogic';

interface UseSectionToggleScrollOptions {
  sectionSelectors: readonly string[];
  disabled?: boolean;
  headerOffset?: number;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable || Boolean(target.closest('[contenteditable="true"]'));
}

function canScrollableAncestorConsume(
  target: EventTarget | null,
  direction: 1 | -1
): boolean {
  if (!(target instanceof HTMLElement)) return false;
  let el: HTMLElement | null = target;

  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight + 2
    ) {
      if (direction === 1 && el.scrollTop + el.clientHeight < el.scrollHeight - 2) {
        return true;
      }
      if (direction === -1 && el.scrollTop > 2) {
        return true;
      }
    }
    el = el.parentElement;
  }

  return false;
}

/**
 * Mouse-only release-triggered section auto-scroll:
 * Allows 1:1 native mouse scrolling while moving, then smoothly glides from the release point
 * to the next or previous section. Touch scrolling runs 100% natively with auto-scroll disabled.
 */
export function useSectionToggleScroll({
  sectionSelectors,
  disabled = false,
  headerOffset = 72,
}: UseSectionToggleScrollOptions): void {
  useEffect(() => {
    if (disabled || sectionSelectors.length === 0) {
      return;
    }

    let animRafId = 0;
    let isAnimating = false;
    let animStartTime = 0;
    let ignoreUntil = 0;

    // Active mouse wheel gesture state (captured when wheel starts, resolved on release)
    let gestureActive = false;
    let gestureStartY = 0;
    let gestureStartIndex = 0;
    let gestureStartTime = 0;
    let gestureTarget: EventTarget | null = null;
    let gestureWheelDeltaY = 0;
    let peakWheelDelta = 0;

    let wheelReleaseTimer = 0;
    let settleSnapshotTimer = 0;

    // Touch tracking (used exclusively to disable auto-scroll during and right after touch)
    let touchActive = false;
    let lastTouchTime = -Infinity;

    const isBlockedByOverlay = () =>
      document.body.style.overflow === 'hidden' ||
      Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));

    const measureSections = (): SectionToggleRect[] => {
      const results: SectionToggleRect[] = [];
      for (const selector of sectionSelectors) {
        const el = document.querySelector<HTMLElement>(selector);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        results.push({
          selector,
          top: rect.top,
          bottom: rect.bottom,
          height: rect.height,
        });
      }
      return results;
    };

    const getMaxScrollY = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    let settledScrollY = window.scrollY;
    let settledSectionIndex = findCurrentSectionIndex({
      sections: measureSections(),
      currentScrollY: window.scrollY,
      maxScrollY: getMaxScrollY(),
      viewportHeight: window.innerHeight,
    });

    const syncSettledAnchor = () => {
      const currentY = window.scrollY;
      settledScrollY = currentY;
      settledSectionIndex = findCurrentSectionIndex({
        sections: measureSections(),
        currentScrollY: currentY,
        maxScrollY: getMaxScrollY(),
        viewportHeight: window.innerHeight,
      });
    };

    const clearTimers = () => {
      if (wheelReleaseTimer) {
        window.clearTimeout(wheelReleaseTimer);
        wheelReleaseTimer = 0;
      }
      if (settleSnapshotTimer) {
        window.clearTimeout(settleSnapshotTimer);
        settleSnapshotTimer = 0;
      }
    };

    const resetGesture = () => {
      clearTimers();
      gestureActive = false;
      gestureTarget = null;
      gestureWheelDeltaY = 0;
      peakWheelDelta = 0;
    };

    const stopAutoScroll = () => {
      if (animRafId) {
        window.cancelAnimationFrame(animRafId);
        animRafId = 0;
      }
      isAnimating = false;
    };

    const animateAutoScrollTo = (targetY: number) => {
      stopAutoScroll();

      const maxScrollY = getMaxScrollY();
      const clampedTarget = Math.max(0, Math.min(maxScrollY, targetY));
      const startY = window.scrollY;
      const distance = clampedTarget - startY;

      if (Math.abs(distance) <= 1) {
        syncSettledAnchor();
        return;
      }

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      if (prefersReducedMotion) {
        window.scrollTo({ top: clampedTarget, behavior: 'instant' as ScrollBehavior });
        ignoreUntil = performance.now() + 90;
        syncSettledAnchor();
        return;
      }

      const durationMs = computeReleaseScrollDuration(distance);
      if (durationMs <= 0) {
        window.scrollTo({ top: clampedTarget, behavior: 'instant' as ScrollBehavior });
        syncSettledAnchor();
        return;
      }

      isAnimating = true;
      animStartTime = performance.now();
      const frameStart = animStartTime - 12;

      const step = (now: number) => {
        if (touchActive) {
          animRafId = 0;
          isAnimating = false;
          return;
        }
        const elapsed = Math.max(0, now - frameStart);
        const progress = Math.min(1, elapsed / durationMs);
        const eased = easeOutCubic(progress);
        const nextY = startY + distance * eased;

        window.scrollTo({ top: nextY, behavior: 'instant' as ScrollBehavior });

        if (progress < 1) {
          animRafId = window.requestAnimationFrame(step);
        } else {
          animRafId = 0;
          isAnimating = false;
          ignoreUntil = performance.now() + 80;
          syncSettledAnchor();
        }
      };

      animRafId = window.requestAnimationFrame(step);
    };

    const commitReleaseSnap = () => {
      if (!gestureActive) return;

      const startIdx = gestureStartIndex;
      const startY = gestureStartY;
      const targetEl = gestureTarget;
      const wheelAccum = gestureWheelDeltaY;
      resetGesture();

      const now = performance.now();
      if (
        isBlockedByOverlay() ||
        !shouldEnableAutoScrollForInput({
          inputSource: 'wheel',
          touchActive,
          msSinceLastTouch: now - lastTouchTime,
        })
      ) {
        syncSettledAnchor();
        return;
      }

      const currentScrollY = window.scrollY;
      const rawDelta = currentScrollY - startY;
      const effectiveDelta = Math.abs(rawDelta) >= 12 ? rawDelta : wheelAccum;

      if (Math.abs(effectiveDelta) < 12) {
        syncSettledAnchor();
        return;
      }

      const direction: 1 | -1 = effectiveDelta > 0 ? 1 : -1;
      if (canScrollableAncestorConsume(targetEl, direction)) {
        syncSettledAnchor();
        return;
      }

      const sections = measureSections();
      const maxScrollY = getMaxScrollY();
      const decision = resolveReleaseAutoScrollTarget({
        sections,
        startIndex: startIdx,
        startScrollY: startY,
        currentScrollY,
        maxScrollY,
        viewportHeight: window.innerHeight,
        headerOffset,
        fallbackDeltaPx: wheelAccum,
      });

      if (!decision) {
        syncSettledAnchor();
        return;
      }
      animateAutoScrollTo(decision.targetY);
    };

    const beginMouseGesture = (target: EventTarget | null, initialWheelDelta: number) => {
      const sections = measureSections();
      const maxScrollY = getMaxScrollY();
      const currentScrollY = window.scrollY;

      const useSettledForWheel =
        Math.abs(currentScrollY - settledScrollY) <=
        Math.max(450, Math.abs(initialWheelDelta) + 120);

      gestureActive = true;
      gestureStartY = useSettledForWheel ? settledScrollY : currentScrollY;
      gestureStartIndex = useSettledForWheel
        ? settledSectionIndex
        : findCurrentSectionIndex({
            sections,
            currentScrollY,
            maxScrollY,
            viewportHeight: window.innerHeight,
          });
      gestureStartTime = performance.now();
      gestureTarget = target;
      gestureWheelDeltaY = 0;
      peakWheelDelta = 0;
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || isBlockedByOverlay()) {
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2 || Math.abs(e.deltaY) < 1) {
        return;
      }

      const now = performance.now();
      if (
        !shouldEnableAutoScrollForInput({
          inputSource: 'wheel',
          touchActive,
          msSinceLastTouch: now - lastTouchTime,
        })
      ) {
        return;
      }

      const direction: 1 | -1 = e.deltaY > 0 ? 1 : -1;
      if (canScrollableAncestorConsume(e.target, direction)) {
        return;
      }

      if (isAnimating) {
        if (now - animStartTime < 140) {
          return;
        }
        stopAutoScroll();
        syncSettledAnchor();
      }

      if (now < ignoreUntil && !gestureActive && Math.abs(e.deltaY) < 18) {
        return;
      }

      if (!gestureActive) {
        clearTimers();
        beginMouseGesture(e.target, e.deltaY);
      }

      gestureWheelDeltaY += e.deltaY;
      const absDelta = Math.abs(e.deltaY);
      if (absDelta > peakWheelDelta) {
        peakWheelDelta = absDelta;
      }

      if (wheelReleaseTimer) {
        window.clearTimeout(wheelReleaseTimer);
      }

      if (peakWheelDelta >= 28 && now - gestureStartTime >= 150 && absDelta <= 4) {
        wheelReleaseTimer = window.setTimeout(commitReleaseSnap, 40);
        return;
      }

      wheelReleaseTimer = window.setTimeout(commitReleaseSnap, 120);
    };

    // Touch events never trigger auto-scroll; cancel any active wheel glide and leave touch 100% native
    const handleTouchStart = () => {
      touchActive = true;
      lastTouchTime = performance.now();
      stopAutoScroll();
      resetGesture();
    };

    const handleTouchMove = () => {
      touchActive = true;
      lastTouchTime = performance.now();
    };

    const handleTouchEnd = () => {
      touchActive = false;
      lastTouchTime = performance.now();
      if (settleSnapshotTimer) {
        window.clearTimeout(settleSnapshotTimer);
      }
      settleSnapshotTimer = window.setTimeout(() => {
        settleSnapshotTimer = 0;
        if (!touchActive && !gestureActive && !isAnimating) {
          syncSettledAnchor();
        }
      }, 90);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        lastTouchTime = performance.now();
        stopAutoScroll();
        resetGesture();
      } else if (e.pointerType === 'mouse') {
        touchActive = false;
        lastTouchTime = -Infinity;
      }
    };

    const handleWindowScroll = () => {
      if (isAnimating || touchActive || gestureActive) return;

      if (settleSnapshotTimer) {
        window.clearTimeout(settleSnapshotTimer);
      }
      settleSnapshotTimer = window.setTimeout(() => {
        settleSnapshotTimer = 0;
        if (!gestureActive && !isAnimating && !touchActive) {
          syncSettledAnchor();
        }
      }, 70);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isBlockedByOverlay() || isEditableElement(e.target)) {
        return;
      }

      let direction: 1 | -1 | null = null;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        direction = 1;
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        direction = -1;
      } else if (e.key === ' ') {
        direction = e.shiftKey ? -1 : 1;
      }

      if (!direction) return;

      const sections = measureSections();
      const maxScrollY = getMaxScrollY();
      const decision = resolveSectionToggleTarget({
        sections,
        currentScrollY: window.scrollY,
        maxScrollY,
        viewportHeight: window.innerHeight,
        headerOffset,
        direction,
      });

      if (decision) {
        e.preventDefault();
        resetGesture();
        animateAutoScrollTo(decision.targetY);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      stopAutoScroll();
      resetGesture();
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleWindowScroll);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sectionSelectors, disabled, headerOffset]);
}
