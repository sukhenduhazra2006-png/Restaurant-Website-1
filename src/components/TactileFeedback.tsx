import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface RipplePoint {
  id: number;
  x: number;
  y: number;
}

/**
 * Provides GPU-composited tactile brass ripple points on tap/click for buttons, rows, and tabs.
 */
export function useTactileRipples() {
  const [ripples, setRipples] = useState<RipplePoint[]>([]);
  const idRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const spawnRipple = useCallback(
    (e: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const hasCoords = e.clientX !== 0 || e.clientY !== 0;
      const x = hasCoords ? e.clientX - rect.left : rect.width / 2;
      const y = hasCoords ? e.clientY - rect.top : rect.height / 2;
      const nextId = ++idRef.current;

      setRipples((prev) => [...prev.slice(-3), { id: nextId, x, y }]);
      const timer = window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== nextId));
        timersRef.current = timersRef.current.filter((t) => t !== timer);
      }, 540);
      timersRef.current.push(timer);
    },
    []
  );

  return { ripples, spawnRipple };
}

export function RippleLayer({
  ripples,
  tone = 'gold',
}: {
  ripples: RipplePoint[];
  tone?: 'gold' | 'dark';
}) {
  if (ripples.length === 0) return null;

  return (
    <>
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
          className={`rosa-click-ripple ${
            tone === 'dark' ? 'rosa-click-ripple--dark' : ''
          }`}
        />
      ))}
    </>
  );
}
