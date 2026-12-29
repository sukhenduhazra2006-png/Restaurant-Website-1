import React, { useEffect, useRef } from 'react';
import { computeBanner3DDepth } from '../utils/rosaLogic';
import { ResilientImage } from './BotanicalOrnaments';

interface ParallaxBannerProps {
  id?: string;
  imageSrc: string;
  imageAlt: string;
  minHeightClass?: string;
  children?: React.ReactNode;
  speed?: number;
}

export function ParallaxBanner({
  id,
  imageSrc,
  imageAlt,
  minHeightClass = 'min-h-[420px]',
  children,
  speed = 0.44,
}: ParallaxBannerProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let ticking = false;

    const updateParallax = (forceUpdate = false) => {
      const section = sectionRef.current;
      const bg = bgRef.current;
      if (!section || !bg) return;

      const rect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;

      if (!forceUpdate && (rect.bottom < -260 || rect.top > viewportHeight + 260)) {
        return;
      }

      const elementCenterOffset = rect.top + rect.height / 2 - viewportHeight / 2;
      const depth = computeBanner3DDepth({
        elementCenterOffset,
        viewportHeight,
        viewportWidth,
        reducedMotion: mediaQuery.matches,
        speed,
      });

      bg.style.transform = `perspective(1050px) translate3d(0, ${depth.bgY}px, 0) scale3d(${depth.bgScale}, ${depth.bgScale}, 1) rotateX(${depth.bgRotateX}deg)`;

      if (scrimRef.current) {
        scrimRef.current.style.opacity = String(depth.scrimOpacity);
      }

      if (sheenRef.current) {
        sheenRef.current.style.transform = `translate3d(0, ${depth.scrimShiftY}px, 0)`;
      }

      if (fgRef.current) {
        fgRef.current.style.transform = `perspective(1050px) translate3d(0, ${depth.fgY}px, 0) scale3d(${depth.fgScale}, ${depth.fgScale}, 1) rotateX(${depth.fgRotateX}deg)`;
        fgRef.current.style.opacity = String(depth.fgOpacity);
      }
    };

    const scheduleUpdate = () => {
      if (!ticking) {
        ticking = true;
        rafId = requestAnimationFrame(() => {
          ticking = false;
          updateParallax(false);
        });
      }
    };

    const handleResize = () => updateParallax(true);

    updateParallax(true);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', handleResize);
    };
  }, [speed]);

  return (
    <section
      id={id}
      ref={sectionRef}
      data-band-dark="true"
      className={`relative w-full ${minHeightClass} overflow-hidden flex items-center justify-center bg-[#1A1A1A]`}
      style={{ perspective: '1050px', transformStyle: 'preserve-3d' }}
    >
      <div
        ref={bgRef}
        className="absolute -top-[34%] -bottom-[34%] -inset-x-[6%] will-change-transform pointer-events-none origin-center"
        style={{
          transform: 'perspective(1050px) translate3d(0, 0, 0) scale3d(1.14, 1.14, 1) rotateX(0deg)',
        }}
      >
        <ResilientImage src={imageSrc} alt={imageAlt} className="w-full h-full" hideFallbackText />
      </div>

      {/* Scroll-configured 3D depth scrim + moving specular light veil */}
      <div
        ref={scrimRef}
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none bg-[rgba(0,0,0,0.44)] bg-gradient-to-b from-black/52 via-black/30 to-black/62"
      >
        <div
          ref={sheenRef}
          className="absolute -inset-x-[10%] -inset-y-[25%] will-change-transform pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 50% 48%, rgba(197, 157, 95, 0.16) 0%, rgba(0, 0, 0, 0.08) 48%, rgba(0, 0, 0, 0.45) 100%)',
          }}
        />
      </div>

      {children && (
        <div
          ref={fgRef}
          className="relative z-10 w-full max-w-[1200px] mx-auto px-6 py-20 text-center will-change-transform origin-center"
        >
          {children}
        </div>
      )}
    </section>
  );
}
