'use client';

import { Car } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * The checker strip where the page hands over to the footer, with a cab that drives across
 * it as the page is scrolled: the top of the page parks it at the kerb on the left, the
 * bottom brings it home on the right.
 *
 * The transform is written straight to the element inside a requestAnimationFrame, so
 * scrolling never re-renders React. Lives outside the footer because the footer clips its
 * overflow for the watermark art, and the cab must ride on top of the strip.
 */
export default function FooterRoad() {
  const trackRef = useRef<HTMLDivElement>(null);
  const carRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Reduced motion parks the cab; the strip stays as plain decoration.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const track = trackRef.current;
      const car = carRef.current;
      if (!track || !car) return;
      // The app scrolls on the <html> element itself, where window.scrollY stays 0, so the
      // position is read from the element and the listener captures on document to hear it.
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, (window.scrollY || doc.scrollTop) / max)) : 0;
      car.style.transform = `translateX(${progress * Math.max(0, track.clientWidth - car.clientWidth)}px)`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    document.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <div ref={trackRef} aria-hidden className="relative">
      {/* The cab, wheels on the strip. */}
      <div ref={carRef} className="absolute bottom-0.5 left-0 will-change-transform">
        <Car className="h-7 w-7 text-ink-900 drop-shadow-sm" fill="hsl(var(--brand-400))" strokeWidth={1.75} />
      </div>

      {/* The taxi signature: a checker strip where the page hands over to the footer. */}
      <div
        className="h-2 w-full"
        style={{
          backgroundImage: 'repeating-linear-gradient(90deg, hsl(var(--brand-400)) 0 10px, transparent 10px 20px)',
          backgroundColor: 'hsl(var(--ink-950, 0 0% 6%))',
        }}
      />
    </div>
  );
}
