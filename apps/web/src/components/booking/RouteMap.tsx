'use client';

import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';

/**
 * Leaflet reads `window` at import time, so the map only ever loads in the browser.
 * The placeholder mirrors the map container so the layout doesn't shift.
 */
export const RouteMap = dynamic(() => import('./RouteMapImpl').then((m) => m.RouteMap), {
  ssr: false,
  loading: () => (
    <div
      className={cn('relative overflow-hidden rounded-2xl bg-ink-100')}
      style={{ minHeight: 280 }}
      aria-hidden
    />
  ),
});
