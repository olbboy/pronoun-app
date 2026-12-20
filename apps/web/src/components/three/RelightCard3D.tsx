import { cn } from '@/lib/utils';
import React, { useEffect, useRef } from 'react';

/**
 * MengTo `relight-painted-surfaces` inspired Studio Relighting Card Wrapper.
 * Steers a warm directional studio reflection and subtle bevel tilt across illustrated cards
 * without spawning extra WebGL contexts (respects prefers-reduced-motion & coarse touch pointers).
 */
export interface RelightCard3DProps {
  children: React.ReactNode;
  className?: string;
}

export function RelightCard3D({ children, className }: RelightCard3DProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    const sheen = sheenRef.current;
    if (!el || !sheen) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hoverable = window.matchMedia('(hover: hover)').matches;
    if (reduced || !hoverable) return;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let active = false;
    let raf = 0;

    const tick = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      el.style.transform = `perspective(900px) rotateX(${(-curY * 3.2).toFixed(2)}deg) rotateY(${(curX * 3.8).toFixed(2)}deg)`;
      const px = ((curX + 1) * 50).toFixed(1);
      const py = ((curY + 1) * 50).toFixed(1);
      sheen.style.opacity = active ? '1' : '0';
      sheen.style.background = `radial-gradient(circle at ${px}% ${py}%, rgba(255, 244, 214, 0.34) 0%, rgba(255, 218, 152, 0.12) 34%, rgba(255, 255, 255, 0) 68%)`;

      if (active || Math.abs(curX) > 0.005 || Math.abs(curY) > 0.005) {
        raf = window.requestAnimationFrame(tick);
      } else {
        el.style.transform = '';
        raf = 0;
      }
    };

    const start = () => {
      if (!raf) raf = window.requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1));
      targetY = Math.max(-1, Math.min(1, ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1));
      active = true;
      start();
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      active = false;
      start();
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className={cn('relative will-change-transform transition-shadow duration-200', className)}
    >
      {children}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}
