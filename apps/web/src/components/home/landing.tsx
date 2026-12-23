'use client';

import DistanceExplorer from '@/components/home/distance-explorer';
import DriverWaitingIllustration from '@/components/home/driver-waiting-illustration';
import EmptyReturns from '@/components/home/empty-returns';
import { BRAND, LANDING } from '@/data/theme.config';
import { useTranslations } from '@/i18n/locale-provider';
import { ArrowRight, CarTaxiFront, CheckCircle2, CornerDownLeft, MapPinned, Phone } from 'lucide-react';
import Link from 'next/link';

/**
 * The public landing page.
 *
 * A client component, because the page is read in two languages and the reader's choice
 * lives in the browser. It costs nothing in SEO: React renders it on the server at the
 * default locale, so the full English page is in the initial HTML for a crawler to read, and
 * a Hindi reader's stored choice is applied on hydration.
 *
 * Not a word of copy is in this file. Every string comes from the catalogues under `home.*`,
 * and the shape of the page - which cards, in what order, with which icon - from `LANDING`
 * in theme.config. The live, interactive work (pricing a trip, dispatching a ride) belongs
 * to the operator portal behind sign-in, where the fare tables are.
 */

/**
 * The hero's illustration: a dispatch card for one job, dressed as glass on the dark hero.
 *
 * Hand-drawn SVG rather than an image so it stays sharp at any size and adds no request, and
 * deliberately an *illustration* - the figures on it are labelled as a sample, never dressed
 * up as a real job, because a real fare comes from the operator's own rate card.
 */
function HeroVisual() {
  const t = useTranslations();

  return (
    <div className="relative mx-auto w-full max-w-md motion-safe:animate-[hero-float_7s_ease-in-out_infinite]">
      <div aria-hidden className="absolute -inset-10 rounded-[3rem] bg-brand-400/20 blur-3xl" />

      <figure className="relative rounded-[2rem] border border-white/10 bg-white/[0.06] p-5 shadow-lift backdrop-blur-xl">
        <div className="relative h-48 overflow-hidden rounded-2xl bg-ink-950/70 ring-1 ring-inset ring-white/10">
          {/* A faint dot grid so the dark map area reads as a map, not a void. */}
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.1)_1px,transparent_1px)] bg-[length:18px_18px]"
          />
          <svg viewBox="0 0 320 190" className="absolute inset-0 h-full w-full" aria-hidden>
            <path
              d="M40 150 C 110 140, 120 60, 200 70 S 270 40, 285 35"
              stroke="hsl(var(--brand-400))"
              strokeWidth="4"
              fill="none"
              strokeDasharray="8 9"
              strokeLinecap="round"
            />
            <circle cx="40" cy="150" r="13" fill="hsl(var(--brand-400))" stroke="hsl(var(--ink-950))" strokeWidth="4" />
            <text x="40" y="155" textAnchor="middle" fontSize="12" fontWeight="700" fill="hsl(var(--ink-950))">
              A
            </text>
            <circle cx="285" cy="35" r="13" fill="#fff" stroke="hsl(var(--ink-950))" strokeWidth="4" />
            <text x="285" y="40" textAnchor="middle" fontSize="12" fontWeight="700" fill="hsl(var(--ink-950))">
              B
            </text>
          </svg>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-white/50">{t('home.hero.card.fareLabel')}</p>
            <p className="text-2xl font-extrabold text-white">{t('home.hero.card.fare')}</p>
          </div>
          <div className="text-right text-sm text-white/60">
            <p>{t('home.hero.card.distance')}</p>
            <p>{t('home.hero.card.duration')}</p>
          </div>
        </div>

        {/* The dispatch row: who the job went to, in the operator's own words. */}
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/[0.07] p-3 ring-1 ring-inset ring-white/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-400 font-bold text-ink-950">RV</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{t('home.hero.card.assigned')}</p>
            <p className="truncate text-xs text-white/50">{t('home.hero.card.vehicle')}</p>
          </div>
        </div>

        {/* The hook to the section below: the one-way is only half the job. */}
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-brand-400/25 bg-brand-400/10 px-3 py-2.5">
          <CornerDownLeft aria-hidden className="h-4 w-4 shrink-0 text-brand-300" />
          <p className="text-xs font-semibold text-brand-200">{t('home.hero.card.returnPosted')}</p>
        </div>

        {/* Said out loud, because a mocked-up fare that looks live is a lie by omission. */}
        <figcaption className="mt-3 text-center text-[11px] text-white/40">{t('home.hero.card.caption')}</figcaption>
      </figure>

      {/* Floating chips: decoration that names the two things an operator wants at a glance. */}
      <div
        aria-hidden
        className="absolute -left-14 top-10 hidden rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 shadow-lift backdrop-blur-xl xl:block"
      >
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">{t('home.hero.card.chipAdvanceLabel')}</p>
        <p className="mt-0.5 text-sm font-bold text-white">{t('home.hero.card.chipAdvanceValue')}</p>
      </div>
      <div
        aria-hidden
        className="absolute -right-14 bottom-24 hidden rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 shadow-lift backdrop-blur-xl xl:block"
      >
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">{t('home.hero.card.chipStatusLabel')}</p>
        <p className="mt-0.5 text-sm font-bold text-white">{t('home.hero.card.chipStatusValue')}</p>
      </div>
    </div>
  );
}

export default function Landing() {
  const t = useTranslations();
  const { hero, features, steps, drivers, finalCta } = LANDING;

  return (
    <main className="bg-white">
      {/* ---------------------------------------------------------------- Hero */}
      {/* `book` is the header's "Book a cab" target for anyone not signed in.
          A dark, centered stage: the teal gradient is the brand surface, the lime carries the
          headline's promise and the one primary action. */}
      <section id="book" className="relative overflow-hidden scroll-mt-24 bg-gradient-to-b from-ink-900 to-ink-950 text-white">
        {/* Glow + dot grid, fading out before the fold so the section ends quietly. */}
        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[-22rem] h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-400/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:26px_26px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-28 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:pb-24 lg:pt-36">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-brand-300 backdrop-blur">
              <span aria-hidden className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-400" />
              </span>
              {t('home.hero.eyebrow')}
            </span>

            {/* The headline is two keys rather than one string split on a comma: Hindi does
                not put the break in the same place, and a split that works in one language
                and not the other is a bug waiting for a translator. */}
            <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl xl:text-7xl">
              {t('home.hero.titleHead')}
              <span className="text-brand-400">{t('home.hero.titleRest')}</span>
            </h1>

            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-white/70">{t('home.hero.subtitle')}</p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href={hero.primaryHref}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-400 px-7 text-sm font-bold text-ink-950 shadow-lg shadow-brand-400/25 transition hover:bg-brand-300 motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              >
                <MapPinned className="h-5 w-5" />
                {t('home.hero.primaryCta')}
              </Link>

              {/* The second action is the differentiator, not a second sign-up: it drops the
                  visitor at the empty-return board, which is the thing worth reading. */}
              <Link
                href={hero.secondaryHref}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 text-sm font-semibold text-white backdrop-blur transition hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              >
                {t('home.hero.secondaryCta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <ul className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-2 text-sm text-white/60">
              {hero.trust.map((key) => (
                <li key={key} className="flex items-center gap-1.5">
                  <CheckCircle2 aria-hidden className="h-4 w-4 text-brand-400" />
                  {t(`home.hero.trust.${key}`)}
                </li>
              ))}
            </ul>
          </div>

          <HeroVisual />
        </div>
      </section>

      <DistanceExplorer />

      {/* ------------------------------------------------------------ Features */}
      <section className="border-y border-ink-100 bg-ink-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">{t('home.features.heading')}</h2>

          {/* The four cards fold to a 2x2 beside the illustration. Picture second on a
              narrow screen: what the product does should come before a drawing of it. */}
          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,440px)_1fr] lg:items-center">
            <DriverWaitingIllustration label={t('home.features.illustrationAlt')} className="order-2 h-auto w-full lg:order-1" />

            <div className="order-1 grid gap-5 sm:grid-cols-2 lg:order-2">
              {features.map(({ key, icon: Icon }) => (
                <div key={key} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                  <div aria-hidden className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink-900">{t(`home.features.${key}.title`)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-600">{t(`home.features.${key}.body`)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- How it works */}
      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:py-20">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{t('home.steps.eyebrow')}</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">{t('home.steps.heading')}</h2>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((key, index) => (
            <li key={key} className="relative rounded-2xl border border-ink-100 p-6">
              <span aria-hidden className="text-5xl font-extrabold text-brand-300">
                0{index + 1}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-ink-900">{t(`home.steps.${key}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{t(`home.steps.${key}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ------------------------------------------------------- Empty returns */}
      {/* Placed straight after "how it works" because it is the step that follows a one-way
          drop: the cab is at the far end with nobody in it, and this is what happens next. */}
      <EmptyReturns />

      {/* ------------------------------------------------------------- Drivers */}
      <section id="drive" className="scroll-mt-24 bg-ink-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-400">{t('home.drivers.eyebrow')}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{t('home.drivers.title')}</h2>
            <p className="mt-4 max-w-lg text-lg text-ink-300">{t('home.drivers.body')}</p>

            <Link
              href={drivers.href}
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-brand-400 px-6 text-sm font-bold text-ink-900 transition-colors hover:bg-brand-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-200"
            >
              {t('home.drivers.cta')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ul className="grid gap-4">
            {drivers.points.map(({ key, icon: Icon }) => (
              <li key={key} className="flex items-center gap-4 rounded-2xl bg-ink-800 p-5">
                <div aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-400 text-ink-900">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-medium">{t(`home.drivers.points.${key}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ----------------------------------------------------------- Final CTA */}
      {/* The closing statement: one dark card, the brand overline, the headline, and the two
          ways to act on it - sign up, or just call. The dashed route and the watermark cab are
          decoration only, hidden from readers. */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-ink-900 via-ink-800 to-ink-950 px-6 py-16 text-center text-white shadow-lift ring-1 ring-inset ring-white/10 sm:px-12 lg:py-20">
          <span aria-hidden className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-brand-400/15 blur-3xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-brand-400/10 blur-3xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-8 -left-6 text-white/[0.05]">
            <CarTaxiFront className="h-44 w-44" strokeWidth={1} />
          </span>
          {/* A dashed A-to-B route drawn across the card, echoing the hero illustration. */}
          <svg
            aria-hidden
            viewBox="0 0 600 60"
            className="pointer-events-none absolute inset-x-0 top-6 mx-auto hidden w-full max-w-xl text-brand-400/40 sm:block"
          >
            <path
              d="M20 45 C 150 55, 250 10, 380 25 S 540 15, 580 20"
              stroke="currentColor"
              strokeWidth="2.5"
              fill="none"
              strokeDasharray="6 8"
              strokeLinecap="round"
            />
            <circle cx="20" cy="45" r="5" fill="currentColor" />
            <circle cx="580" cy="20" r="5" fill="currentColor" />
          </svg>

          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-300">{BRAND.name}</p>
            <h2 className="mx-auto mt-3 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">{t('home.finalCta.title')}</h2>
            <p className="mx-auto mt-4 max-w-md text-white/70">{t('home.finalCta.body', { brand: BRAND.name })}</p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={finalCta.href}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-400 px-7 text-sm font-bold text-ink-950 shadow-md shadow-brand-500/25 transition hover:brightness-95 motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              >
                {t('home.finalCta.cta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={`tel:${BRAND.phone.replace(/[^\d+]/g, '')}`}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-7 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              >
                <Phone className="h-4 w-4" />
                {BRAND.phone}
              </a>
            </div>

            <p className="mt-8 text-xs text-white/40">{t('home.finalCta.tagline')}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
