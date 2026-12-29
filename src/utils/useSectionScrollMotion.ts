import { useEffect, type RefObject } from 'react';
import {
  computeDirectionalScrollMotion,
  computeScrollFadeOpacity,
  computeSectionScrollProgress,
} from './rosaLogic';

/**
 * Drives per-element directional scroll parallax and scroll-linked fade (--sx, --sy, --ss, --so)
 * anchored to the parent section's scroll position.
 * Batches DOM layout reads before style writes inside requestAnimationFrame.
 */
export function useSectionScrollMotion(sectionRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let ticking = false;

    const applyMotion = (force = false) => {
      const targetSection = sectionRef.current;
      if (!targetSection) return;

      const rect = targetSection.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;

      if (!force && (rect.bottom < -320 || rect.top > viewportHeight + 320)) {
        return;
      }

      const progress = computeSectionScrollProgress({
        sectionTop: rect.top,
        sectionHeight: rect.height,
        viewportHeight,
      });
      const reducedMotion = mediaQuery.matches;

      const nodes = Array.from(
        targetSection.querySelectorAll<HTMLElement>(
          '[data-scroll-vx], [data-scroll-vy], [data-scroll-ox], [data-scroll-oy], [data-scroll-fade]'
        )
      );

      // Compute all values before writing styles
      const updates = nodes.map((node) => {
        const vx = Number(node.getAttribute('data-scroll-vx') ?? '0');
        const vy = Number(node.getAttribute('data-scroll-vy') ?? '0');
        const ox = Number(node.getAttribute('data-scroll-ox') ?? '0');
        const oy = Number(node.getAttribute('data-scroll-oy') ?? '0');
        const baseScaleAttr = node.getAttribute('data-scroll-scale');
        const scaleRangeAttr = node.getAttribute('data-scroll-scale-range');
        const mobileXAttr = node.getAttribute('data-scroll-mobile-x');
        const mobileYAttr = node.getAttribute('data-scroll-mobile-y');
        const hasFade = node.getAttribute('data-scroll-fade') === 'true';
        const fadeStaggerAttr = node.getAttribute('data-scroll-fade-stagger');

        const { x, y, scale } = computeDirectionalScrollMotion({
          progress,
          viewportWidth,
          reducedMotion,
          vector: {
            vx: Number.isFinite(vx) ? vx : 0,
            vy: Number.isFinite(vy) ? vy : 0,
            ox: Number.isFinite(ox) ? ox : 0,
            oy: Number.isFinite(oy) ? oy : 0,
            baseScale: baseScaleAttr ? Number(baseScaleAttr) : 1,
            scaleRange: scaleRangeAttr ? Number(scaleRangeAttr) : 0,
            mobileXFactor: mobileXAttr !== null ? Number(mobileXAttr) : undefined,
            mobileYFactor: mobileYAttr !== null ? Number(mobileYAttr) : undefined,
          },
        });

        const opacity = hasFade
          ? computeScrollFadeOpacity({
              progress,
              reducedMotion,
              staggerOffset: fadeStaggerAttr ? Number(fadeStaggerAttr) : 0,
            })
          : null;

        return { node, x, y, scale, hasScale: baseScaleAttr !== null, opacity };
      });

      for (const item of updates) {
        item.node.style.setProperty('--sx', `${item.x}px`);
        item.node.style.setProperty('--sy', `${item.y}px`);
        if (item.hasScale) {
          item.node.style.setProperty('--ss', `${item.scale}`);
        }
        if (item.opacity !== null) {
          item.node.style.setProperty('--so', `${item.opacity}`);
        }
      }
    };

    const scheduleFrame = () => {
      if (!ticking) {
        ticking = true;
        rafId = requestAnimationFrame(() => {
          ticking = false;
          applyMotion(false);
        });
      }
    };

    const handleResize = () => applyMotion(true);
    const handleMediaChange = () => applyMotion(true);

    applyMotion(true);
    window.addEventListener('scroll', scheduleFrame, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    mediaQuery.addEventListener?.('change', handleMediaChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleFrame);
      window.removeEventListener('resize', handleResize);
      mediaQuery.removeEventListener?.('change', handleMediaChange);
    };
  }, [sectionRef]);
}
