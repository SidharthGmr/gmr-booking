'use client';

import { BookingMap } from '@/components/taxi/booking-map';
import { PlacePicker, type PlacePoint } from '@/components/taxi/place-picker';
import { isMapUnavailable, useRoadRoute } from '@/hooks/service-hooks/useMapService';
import { LOCATE_MESSAGE_KEY, useCurrentPosition } from '@/hooks/use-current-position';
import { useTranslations } from '@/i18n/locale-provider';
import { ArrowUpDown, CarTaxiFront, Clock3, Gauge, LocateFixed, MapPinned, Route as RouteIcon } from 'lucide-react';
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
 *
 * The map opens on the visitor: the browser is asked for their location as the section
 * mounts, and the fix - if they allow it - is what the camera frames, and what "From" is
 * filled with when they ask for it. A refusal costs nothing. Every control here still works
 * without a fix, the map keeps its wider view, and nothing asks a second time.
 */

const chip = 'flex items-center gap-2 rounded-xl border border-ink-100 bg-card px-3.5 py-2.5 shadow-sm';

export default function DistanceExplorer() {
  const t = useTranslations();
  const [from, setFrom] = useState<PlacePoint | null>(null);
  const [to, setTo] = useState<PlacePoint | null>(null);

  // `auto`: the prompt goes up with the section, so the map can open where the visitor is
  // rather than on the whole of India. The hook asks once and never nags.
  const { position: here, status: locate, request: locateMe } = useCurrentPosition({ auto: true });
  // The hook reports a status; the words for it live in the catalogues like everything else.
  const locateMessageKey = LOCATE_MESSAGE_KEY[locate];

  /**
   * "Use my location" fills From with the fix.
   *
   * It asks again rather than reusing `here`, because the stored fix may be minutes old and
   * because this is the click that re-raises the prompt for anyone who dismissed the first
   * one. The address is a label, not a geocode: the coordinates are what the route is
   * measured from, and claiming a street name we have not looked up would be a guess.
   */
  const fillFromCurrentLocation = async () => {
    const point = await locateMe();
    if (point) setFrom({ address: t('home.quote.myLocation'), ...point });
  };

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
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-brand-600">{t('home.quote.eyebrow')}</p>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink-900">{t('home.quote.heading')}</h2>
          <p className="mt-2 text-ink-600">{t('home.quote.body')}</p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
          <div className="space-y-4">
            {/* The pickers: same A/B language as the booking form, so this screen teaches that one. */}
            <div className="rounded-2xl border border-ink-100 bg-card p-5 shadow-card">
              <PlacePicker
                label={t('home.quote.fromLabel')}
                marker="A"
                value={from}
                onChange={setFrom}
                placeholder={t('home.quote.fromPlaceholder')}
                near={to}
              />
              <div className="relative my-1 flex justify-center">
                <button
                  type="button"
                  onClick={swap}
                  aria-label={t('home.quote.swap')}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-200 bg-card text-ink-500 shadow-sm transition hover:border-ink-300 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </div>
              <PlacePicker
                label={t('home.quote.toLabel')}
                marker="B"
                value={to}
                onChange={setTo}
                placeholder={t('home.quote.toPlaceholder')}
                near={from}
              />

              {/* The one control the browser prompt hangs off. Hidden only when the browser
                  has no geolocation to offer at all - a blocked permission still gets the
                  button, because clicking it is how the prompt comes back. */}
              {locate === 'unsupported' ? null : (
                <div className="mt-4 border-t border-ink-100 pt-4">
                  <button
                    type="button"
                    onClick={() => void fillFromCurrentLocation()}
                    disabled={locate === 'locating'}
                    className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-card px-4 py-2 text-sm font-semibold text-ink-900 shadow-sm transition hover:border-ink-300 hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <LocateFixed aria-hidden className={`h-4 w-4 text-brand-600 ${locate === 'locating' ? 'motion-safe:animate-pulse' : ''}`} />
                    {locate === 'locating' ? t('home.quote.locating') : t('home.quote.useMyLocation')}
                  </button>

                  {/* `role="status"` so the result of the prompt is announced, not just drawn. */}
                  <p role="status" className="mb-0 mt-2 text-xs text-ink-500">
                    {locateMessageKey ? t(locateMessageKey) : t(here ? 'home.quote.locateReady' : 'home.quote.locateIdle')}
                  </p>
                </div>
              )}
            </div>

            {/* The answer. Every state of the lookup is written out, so the card never sits blank. */}
            <div className="rounded-2xl border border-ink-100 bg-card p-5 shadow-card">
              {route ? (
                <div>
                  <p className="mb-0 text-xs font-bold uppercase tracking-[0.16em] text-ink-400">{t('home.quote.byRoad')}</p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <span className={chip}>
                      <RouteIcon aria-hidden className="h-4 w-4 text-brand-600" />
                      <span className="text-sm font-bold text-ink-900">{t('home.quote.km', { km: route.distanceKm })}</span>
                    </span>
                    <span className={chip}>
                      <Clock3 aria-hidden className="h-4 w-4 text-brand-600" />
                      <span className="text-sm font-bold text-ink-900">{t('home.quote.minutes', { minutes: route.durationMinutes })}</span>
                    </span>
                    {avgSpeed ? (
                      <span className={chip}>
                        <Gauge aria-hidden className="h-4 w-4 text-brand-600" />
                        <span className="text-sm font-bold text-ink-900">{t('home.quote.speed', { speed: avgSpeed })}</span>
                      </span>
                    ) : null}
                  </div>
                  <p className="mb-0 mt-4 truncate text-sm text-ink-600" title={`${from?.address} to ${to?.address}`}>
                    <span className="font-semibold text-ink-900">{from?.address}</span> →{' '}
                    <span className="font-semibold text-ink-900">{to?.address}</span>
                  </p>
                  <Link
                    href="/#book"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-site-accent px-5 py-2.5 text-sm font-bold text-site-accent-foreground shadow-sm transition hover:brightness-95 motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <CarTaxiFront className="h-4 w-4" />
                    {t('home.quote.assignCta')}
                  </Link>
                </div>
              ) : measuring ? (
                <p className="mb-0 flex items-center gap-2 text-sm text-ink-600">
                  <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
                  {t('home.quote.measuring')}
                </p>
              ) : unavailable ? (
                <p className="mb-0 text-sm text-ink-600">{t('home.quote.unavailable')}</p>
              ) : (
                <div className="flex items-start gap-3">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-brand-300">
                    <MapPinned className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="mb-0 text-sm font-bold text-ink-900">{t('home.quote.emptyTitle')}</p>
                    <p className="mb-0 mt-0.5 text-sm text-ink-600">{t('home.quote.emptyBody')}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* `here` is the blue dot, and the map's centre until a place is picked. */}
          <BookingMap pickup={from} drop={to} here={here} />
        </div>
      </div>
    </section>
  );
}
