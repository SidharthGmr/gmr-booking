import DistanceExplorer from '@/components/home/distance-explorer';
import { BRAND, LANDING } from '@/data/theme.config';
import { ArrowRight, CarTaxiFront, CheckCircle2, MapPinned, Phone, Star } from 'lucide-react';
import Link from 'next/link';

/**
 * The public landing page.
 *
 * A server component on purpose: every word of it is static copy, so it ships in the initial
 * HTML with no JavaScript needed to read it, and the page is indexable in full. The live,
 * interactive work - pricing a trip, requesting a ride - belongs to the customer portal
 * behind sign-in, which is where the fare can actually be computed.
 *
 * Colours come from the `brand` (taxi yellow) and `ink` (night-road navy) scales rather than
 * the app's `--primary` tokens: a taxi is yellow in dark mode too.
 */

/**
 * The hero's illustration: a stylised route card, dressed as glass on the dark hero.
 *
 * Hand-drawn SVG rather than an image so it stays sharp at any size and adds no request, and
 * deliberately an *illustration* - the figures on it are shown as a sample, never dressed up
 * as a real quote, because a real quote needs real coordinates.
 */
function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md motion-safe:animate-[hero-float_7s_ease-in-out_infinite]">
      <div aria-hidden className="absolute -inset-10 rounded-[3rem] bg-brand-400/20 blur-3xl" />

      <figure className="relative rounded-[2rem] border border-white/10 bg-white/[0.06] p-5 shadow-lift backdrop-blur-xl">
        <div className="relative h-48 overflow-hidden rounded-2xl bg-ink-950/70 ring-1 ring-inset ring-white/10">
          {/* A faint dot grid so the dark map area reads as a map, not a void. */}
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.1)_1px,transparent_1px)] bg-[length:18px_18px]" />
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
            <p className="text-xs font-medium uppercase tracking-wider text-white/50">Estimated fare</p>
            <p className="text-2xl font-extrabold text-white">₹ 248.00</p>
          </div>
          <div className="text-right text-sm text-white/60">
            <p>14.2 km</p>
            <p>~30 min</p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/[0.07] p-3 ring-1 ring-inset ring-white/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-400 font-bold text-ink-950">RV</div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-semibold text-white">Rohit is on the way</p>
            <p className="truncate text-xs text-white/50">White Dzire · DL01AB1234</p>
          </div>
          <span className="flex items-center gap-1 text-sm font-semibold text-white">
            <Star className="h-4 w-4 fill-brand-400 text-brand-400" /> 4.9
          </span>
        </div>

        {/* Said out loud, because a mocked-up fare that looks live is a lie by omission. */}
        <figcaption className="mt-3 text-center text-[11px] text-white/40">Sample trip - your fare is calculated from your own route.</figcaption>
      </figure>

      {/* Floating proof chips: decoration that repeats the two claims the product keeps. */}
      <div
        aria-hidden
        className="absolute -left-14 top-10 hidden rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 shadow-lift backdrop-blur-xl xl:block"
      >
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">Fare locked</p>
        <p className="mt-0.5 text-sm font-bold text-white">Before pickup</p>
      </div>
      <div
        aria-hidden
        className="absolute -right-14 bottom-24 hidden rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 shadow-lift backdrop-blur-xl xl:block"
      >
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">Every driver</p>
        <p className="mt-0.5 text-sm font-bold text-white">Licence verified</p>
      </div>
    </div>
  );
}

export default function Landing() {
  const { hero, features, steps, drivers, finalCta } = LANDING;
  // "Your ride, right on time." -> the clause after the first comma is highlighted; copy
  // without a comma simply renders whole, so editing theme.config.ts cannot break the hero.
  const [titleHead, titleRest] = hero.title.split(/,([\s\S]*)/);

  return (
    <main className="bg-white">
      {/* ---------------------------------------------------------------- Hero */}
      {/* `book` is the header's "Book a cab" target for anyone not signed in: the ride form
          lives in this section, and it collects the trip before asking for an account.
          A dark, centered stage after the Lexend template: the teal gradient is the brand
          surface, the lime carries the headline's promise and the one primary action. */}
      <section id="book" className="relative overflow-hidden scroll-mt-24 bg-gradient-to-b from-ink-900 to-ink-950 text-white">
        {/* Glow + dot grid, fading out before the fold so the section ends quietly. */}
        <span aria-hidden className="pointer-events-none absolute left-1/2 top-[-22rem] h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-400/15 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:26px_26px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:pb-24 lg:pt-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-brand-300 backdrop-blur">
              <span aria-hidden className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-400" />
              </span>
              {hero.eyebrow}
            </span>

            {/* The clause after the comma is the promise, so it wears the lime. */}
            <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl xl:text-7xl">
              {titleHead}
              {titleRest ? (
                <>
                  ,<span className="text-brand-400">{titleRest}</span>
                </>
              ) : null}
            </h1>

            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-white/70">{hero.subtitle}</p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/sign-up"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-400 px-7 text-sm font-bold text-ink-950 shadow-lg shadow-brand-400/25 transition hover:bg-brand-300 motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              >
                <MapPinned className="h-5 w-5" />
                {hero.primaryCta}
              </Link>

              <Link
                href="/sign-up?role=driver"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 text-sm font-semibold text-white backdrop-blur transition hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              >
                {hero.secondaryCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <ul className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-2 text-sm text-white/60">
              {hero.trust.map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 aria-hidden className="h-4 w-4 text-brand-400" />
                  {item}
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
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            Everything you need from a ride. Nothing you don&rsquo;t.
          </h2>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                <div aria-hidden className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-600">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- How it works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">How it works</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">Three taps to your destination</h2>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="relative rounded-2xl border border-ink-100 p-6">
              <span aria-hidden className="text-5xl font-extrabold text-brand-300">
                0{index + 1}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-ink-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ------------------------------------------------- Distance explorer */}
     

      {/* ------------------------------------------------------------- Drivers */}
      <section id="drive" className="bg-ink-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-400">{drivers.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{drivers.title}</h2>
            <p className="mt-4 max-w-lg text-lg text-ink-300">{drivers.body}</p>

            <Link
              href="/sign-up?role=driver"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-brand-400 px-6 text-sm font-bold text-ink-900 transition-colors hover:bg-brand-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-200"
            >
              {drivers.cta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ul className="grid gap-4">
            {drivers.points.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-4 rounded-2xl bg-ink-800 p-5">
                <div aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-400 text-ink-900">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-medium">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ----------------------------------------------------------- Final CTA */}
      {/* The closing statement: one black card, the brand overline, the headline, and the two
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
          <svg aria-hidden viewBox="0 0 600 60" className="pointer-events-none absolute inset-x-0 top-6 mx-auto hidden w-full max-w-xl text-brand-400/40 sm:block">
            <path d="M20 45 C 150 55, 250 10, 380 25 S 540 15, 580 20" stroke="currentColor" strokeWidth="2.5" fill="none" strokeDasharray="6 8" strokeLinecap="round" />
            <circle cx="20" cy="45" r="5" fill="currentColor" />
            <circle cx="580" cy="20" r="5" fill="currentColor" />
          </svg>

          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-300">{BRAND.name}</p>
            <h2 className="mx-auto mt-3 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">{finalCta.title}</h2>
            <p className="mx-auto mt-4 max-w-md text-white/70">{finalCta.body}</p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/sign-up"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-400 px-7 text-sm font-bold text-ink-950 shadow-md shadow-brand-500/25 transition hover:brightness-95 motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              >
                {finalCta.cta}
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

            <p className="mt-8 text-xs text-white/40">{BRAND.tagline}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
