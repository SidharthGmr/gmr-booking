'use client';

import { BookingMap } from '@/components/taxi/booking-map';
import { PlacePicker, type PlacePoint } from '@/components/taxi/place-picker';
import { isMapUnavailable, useRoadRoute } from '@/hooks/service-hooks/useMapService';
import { ArrowUpDown, CarTaxiFront, Clock3, Gauge, MapPinned, Route as RouteIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

/*
 * The homepage's distance checker: two place searches and the map, nothing to sign in for.
 *
 * It answers the question a visitor actually has before booking - "how far is it, really?" -
 * with the same place search, road routing and map the booking screen uses, so the number
 * here is the number the fare will be built from. No fare is shown: a real quote needs the
 * fare tables behind sign-in, and a made-up figure would only have to be walked back.
 *
 * The route query is the same hook BookingMap runs internally, so React Query serves both
 * from one request.
 */

const chip = 'flex items-center gap-2 rounded-xl border border-ink-100 bg-card px-3.5 py-2.5 shadow-sm';

export default function DistanceExplorer() {
  const [from, setFrom] = useState<PlacePoint | null>(null);
  const [to, setTo] = useState<PlacePoint | null>(null);

  const routeQuery = useRoadRoute(from, to);
  const route = from && to ? (routeQuery.data ?? null) : null;
  const measuring = Boolean(from && to) && routeQuery.isFetching;
  const unavailable = isMapUnavailable(routeQuery.error);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  // Average road speed, from the route itself - it tells a visitor what kind of road it is.
  const avgSpeed = route && route.durationMinutes > 0 ? Math.round((route.distanceKm / route.durationMinutes) * 60) : null;

  return (
    <section id="distance" className="border-y border-ink-100 bg-ink-50/60 scroll-mt-24">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Plan ahead</p>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink-900">How far is it, really?</h2>
          <p className="mt-2 text-ink-600">
            Search any two places and we will measure the road between them - distance, driving time, and the route on the map. No sign-in needed.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
          <div className="space-y-4">
            {/* The pickers: same A/B language as the booking form, so this screen teaches that one. */}
            <div className="rounded-2xl border border-ink-100 bg-card p-5 shadow-card">
              <PlacePicker label="From" marker="A" value={from} onChange={setFrom} placeholder="Search a pickup point" near={to} />
              <div className="relative my-1 flex justify-center">
                <button
                  type="button"
                  onClick={swap}
                  aria-label="Swap the two places"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-200 bg-card text-ink-500 shadow-sm transition hover:border-ink-300 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </div>
              <PlacePicker label="To" marker="B" value={to} onChange={setTo} placeholder="Search a destination" near={from} />
            </div>

            {/* The answer. Every state of the lookup is written out, so the card never sits blank. */}
            <div className="rounded-2xl border border-ink-100 bg-card p-5 shadow-card">
              {route ? (
                <div>
                  <p className="mb-0 text-xs font-bold uppercase tracking-[0.16em] text-ink-400">By road</p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <span className={chip}>
                      <RouteIcon aria-hidden className="h-4 w-4 text-brand-600" />
                      <span className="text-sm font-bold text-ink-900">{route.distanceKm} km</span>
                    </span>
                    <span className={chip}>
                      <Clock3 aria-hidden className="h-4 w-4 text-brand-600" />
                      <span className="text-sm font-bold text-ink-900">about {route.durationMinutes} min</span>
                    </span>
                    {avgSpeed ? (
                      <span className={chip}>
                        <Gauge aria-hidden className="h-4 w-4 text-brand-600" />
                        <span className="text-sm font-bold text-ink-900">~{avgSpeed} km/h</span>
                      </span>
                    ) : null}
                  </div>
                  <p className="mb-0 mt-4 truncate text-sm text-ink-600" title={`${from?.address} to ${to?.address}`}>
                    <span className="font-semibold text-ink-900">{from?.address}</span> → <span className="font-semibold text-ink-900">{to?.address}</span>
                  </p>
                  <Link
                    href="/#book"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-site-accent px-5 py-2.5 text-sm font-bold text-site-accent-foreground shadow-sm transition hover:brightness-95 motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <CarTaxiFront className="h-4 w-4" />
                    Get the fare for this trip
                  </Link>
                </div>
              ) : measuring ? (
                <p className="mb-0 flex items-center gap-2 text-sm text-ink-600">
                  <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
                  Measuring the road…
                </p>
              ) : unavailable ? (
                <p className="mb-0 text-sm text-ink-600">The map service is catching its breath. Please try again in a moment.</p>
              ) : (
                <div className="flex items-start gap-3">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-brand-300">
                    <MapPinned className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="mb-0 text-sm font-bold text-ink-900">Pick two places</p>
                    <p className="mb-0 mt-0.5 text-sm text-ink-600">Choose a start and an end, and the distance and driving time appear here.</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <BookingMap pickup={from} drop={to} />
        </div>
      </div>
    </section>
  );
}
