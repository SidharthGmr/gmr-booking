'use client';

import { BRAND, EMPTY_RETURNS } from '@/data/theme.config';
import { useLocale } from '@/i18n/locale-provider';
import { ArrowRight, CornerDownLeft, MoveRight, Users } from 'lucide-react';
import Link from 'next/link';

/**
 * The empty-return board.
 *
 * Copy and an illustration, nothing live: the real board - actual legs, with actual
 * operators behind them - belongs behind sign-in, where an operator's own fleet is known.
 *
 * The listings below are **illustrations**. They are captioned and badged as such, and they
 * carry no fare: a made-up price dressed as a live offer is exactly the thing this page must
 * not do, and a route with a time makes the point without one. Their words (places, times,
 * vehicles, operators) come from the catalogues, so a Hindi reader sees गया, not Gaya; only
 * their numbers come from `EMPTY_RETURNS.samples`.
 */
export default function EmptyReturns() {
  const { t, formatNumber } = useLocale();
  const { id, steps, points, samples, ctaHref, bookHref } = EMPTY_RETURNS;

  return (
    <section id={id} className="relative overflow-hidden scroll-mt-24 bg-ink-950 text-white">
      {/* The same lime glow and dot grid as the hero, so the page's two dark stages read as
          one surface rather than two unrelated blocks. */}
      <span aria-hidden className="pointer-events-none absolute -left-40 top-0 h-[32rem] w-[32rem] rounded-full bg-brand-400/10 blur-3xl" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[length:26px_26px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-brand-300">
            <CornerDownLeft aria-hidden className="h-3.5 w-3.5" />
            {t('home.emptyReturns.eyebrow')}
          </span>

          <h2 className="mt-6 text-balance text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
            {t('home.emptyReturns.title')}
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-white/70">{t('home.emptyReturns.body', { brand: BRAND.name })}</p>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-14">
          {/* ------------------------------------------------ how a return gets filled */}
          <div>
            <ol className="relative space-y-7 border-l border-white/10 pl-7">
              {steps.map((key, index) => (
                <li key={key} className="relative">
                  {/* The numbered node sits on the rule, so the three steps read as one run. */}
                  <span
                    aria-hidden
                    className="absolute -left-[calc(1.75rem+1px)] flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-brand-400 text-xs font-extrabold text-ink-950"
                  >
                    {formatNumber(index + 1)}
                  </span>
                  <h3 className="text-base font-bold text-white">{t(`home.emptyReturns.steps.${key}.title`)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">{t(`home.emptyReturns.steps.${key}.body`)}</p>
                </li>
              ))}
            </ol>

            <ul className="mt-10 grid gap-3 sm:grid-cols-2">
              {points.map(({ key, icon: Icon }) => (
                <li key={key} className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.04] p-4">
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-400/15 text-brand-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm leading-relaxed text-white/75">{t(`home.emptyReturns.points.${key}`)}</span>
                </li>
              ))}
            </ul>

            <Link
              href={ctaHref}
              className="mt-9 inline-flex h-12 items-center gap-2 rounded-full bg-brand-400 px-7 text-sm font-bold text-ink-950 shadow-lg shadow-brand-400/20 transition hover:bg-brand-300 motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950"
            >
              {t('home.emptyReturns.cta')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* ------------------------------------------------------------- the board */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-ink-950/50 backdrop-blur-sm sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-white/70">{t('home.emptyReturns.board.title')}</h3>
              <span className="rounded-full bg-brand-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-300">
                {t('home.emptyReturns.board.sample')}
              </span>
            </div>

            <ul className="mt-4 space-y-3">
              {samples.map(({ key, seats, km }) => (
                <li key={key} className="rounded-2xl border border-white/[0.07] bg-ink-900/70 p-4 transition-colors hover:border-brand-400/30">
                  {/* The route is the headline of a leg - where the cab already is, and
                      where it is already going. Everything else is a qualifier. */}
                  <div className="flex flex-wrap items-center gap-2 text-base font-bold">
                    <span>{t(`home.emptyReturns.samples.${key}.from`)}</span>
                    <MoveRight aria-hidden className="h-4 w-4 text-brand-400" />
                    <span>{t(`home.emptyReturns.samples.${key}.to`)}</span>
                    <span className="ml-auto text-xs font-semibold text-white/50">{t('home.emptyReturns.board.km', { km: formatNumber(km) })}</span>
                  </div>

                  <dl className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/55">
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">{t('home.emptyReturns.board.leavesLabel')}</dt>
                      <dd className="font-semibold text-brand-300">{t(`home.emptyReturns.samples.${key}.leaves`)}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">{t('home.emptyReturns.board.vehicleLabel')}</dt>
                      <dd>{t(`home.emptyReturns.samples.${key}.vehicle`)}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">{t('home.emptyReturns.board.seatsLabel')}</dt>
                      <dd className="flex items-center gap-1">
                        <Users aria-hidden className="h-3.5 w-3.5" />
                        {formatNumber(seats)}
                      </dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">{t('home.emptyReturns.board.operatorLabel')}</dt>
                      <dd>{t(`home.emptyReturns.samples.${key}.agency`)}</dd>
                    </div>
                  </dl>

                  {/* Deliberately not a button. Booking a leg needs an operator account, and
                      a control that cannot do its job is worse than a link to the thing that can. */}
                  <Link
                    href={bookHref}
                    className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-300 transition-colors hover:text-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
                  >
                    {t('home.emptyReturns.board.cta')}
                    <ArrowRight aria-hidden className="h-3.5 w-3.5" />
                  </Link>
                </li>
              ))}
            </ul>

            <p className="mb-0 mt-4 text-xs leading-relaxed text-white/40">{t('home.emptyReturns.board.note')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
