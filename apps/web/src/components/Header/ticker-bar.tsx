'use client';

import { useTranslations } from '@/i18n/locale-provider';
import { Sparkles } from 'lucide-react';
import Link from 'next/link';

/**
 * The promo ticker above the header card: one offer, repeated into a seamless marquee.
 * The whole strip is a single link to the sign-up page.
 *
 * The track holds its sequence twice and the `ticker` animation slides it exactly half
 * way before starting over, so the loop has no visible seam. The moving copy is
 * aria-hidden - a screen reader hears the offer once, from the link's sr-only text -
 * and the strip stands still under reduced motion and while hovered, because an offer
 * someone is trying to read should hold still for them.
 */
export function TickerBar() {
  const t = useTranslations();
  const offer = t('home.ticker.offer');

  // Six repeats per half outruns any viewport the bar is shown on, so the track is
  // always wider than the strip and the slide never exposes its own end.
  const half = (
    <span className="flex shrink-0 items-center">
      {Array.from({ length: 6 }).map((_, index) => (
        <span key={index} className="flex shrink-0 items-center gap-2 pr-10">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap text-xs font-bold uppercase tracking-wider">{offer}</span>
        </span>
      ))}
    </span>
  );

  return (
    <Link
      href="/sign-up"
      className="group pointer-events-auto relative block w-full overflow-hidden border-b border-ink-950/10 bg-brand py-1.5 text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink-900"
    >
      <span className="sr-only">{t('home.ticker.aria')}</span>
      <div aria-hidden className="flex w-max animate-ticker group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {half}
        {half}
      </div>
    </Link>
  );
}
