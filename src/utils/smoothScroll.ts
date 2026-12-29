import {
  computeSmoothScrollDuration,
  interpolateScrollPosition,
} from './rosaLogic';

let activeRafId = 0;
let cleanupListeners: (() => void) | null = null;

function stopActiveScroll(): void {
  if (activeRafId) {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = 0;
  }
  if (cleanupListeners) {
    cleanupListeners();
    cleanupListeners = null;
  }
}

/**
 * Smoothly animates window scrollY to targetY using requestAnimationFrame and a
 * slower cubic ease-in-out curve, cancelling automatically on user input.
 */
export function smoothScrollToY(targetY: number): void {
  stopActiveScroll();

  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  const clampedTarget = Math.min(Math.max(0, targetY), maxScroll);
  const startY = window.scrollY;
  const distance = clampedTarget - startY;

  if (Math.abs(distance) <= 1) {
    return;
  }

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  if (prefersReducedMotion) {
    window.scrollTo({ top: clampedTarget, behavior: 'instant' as ScrollBehavior });
    return;
  }

  const durationMs = computeSmoothScrollDuration(distance);
  if (durationMs <= 0) {
    window.scrollTo({ top: clampedTarget, behavior: 'instant' as ScrollBehavior });
    return;
  }

  const handleUserInterrupt = () => {
    stopActiveScroll();
  };

  const handleKeyInterrupt = (event: KeyboardEvent) => {
    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'PageUp' ||
      event.key === 'PageDown' ||
      event.key === 'Home' ||
      event.key === 'End' ||
      event.key === ' '
    ) {
      stopActiveScroll();
    }
  };

  window.addEventListener('wheel', handleUserInterrupt, { passive: true });
  window.addEventListener('touchstart', handleUserInterrupt, { passive: true });
  window.addEventListener('keydown', handleKeyInterrupt, { passive: true });

  cleanupListeners = () => {
    window.removeEventListener('wheel', handleUserInterrupt);
    window.removeEventListener('touchstart', handleUserInterrupt);
    window.removeEventListener('keydown', handleKeyInterrupt);
  };

  let startTime: number | null = null;

  const step = (now: number) => {
    if (startTime === null) {
      startTime = now;
    }

    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const nextY = interpolateScrollPosition({
      startY,
      targetY: clampedTarget,
      progress,
    });

    // Use behavior: 'instant' per frame so html { scroll-behavior: smooth } does not interfere
    window.scrollTo({ top: nextY, behavior: 'instant' as ScrollBehavior });

    if (progress < 1) {
      activeRafId = window.requestAnimationFrame(step);
    } else {
      stopActiveScroll();
    }
  };

  activeRafId = window.requestAnimationFrame(step);
}
