import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  MapPinned,
  ReceiptText,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { landing } from '@/content/copy';

const featureIcons = [ReceiptText, ShieldCheck, Clock3, Star];

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-brand-200/70 via-brand-100/40 to-transparent blur-2xl" />
      <div className="relative rounded-[2rem] border border-ink-100 bg-white p-5 shadow-lift">
        <div className="relative h-48 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#EEF2F7_25%,#E4E9F1_25%,#E4E9F1_50%,#EEF2F7_50%,#EEF2F7_75%,#E4E9F1_75%)] bg-[length:28px_28px]">
          <svg viewBox="0 0 320 190" className="absolute inset-0 h-full w-full" aria-hidden>
            <path d="M40 150 C 110 140, 120 60, 200 70 S 270 40, 285 35" stroke="#0F172A" strokeWidth="4" fill="none" strokeDasharray="8 9" strokeLinecap="round" />
            <circle cx="40" cy="150" r="13" fill="#FFC21F" stroke="#fff" strokeWidth="4" />
            <text x="40" y="155" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">A</text>
            <circle cx="285" cy="35" r="13" fill="#34D399" stroke="#fff" strokeWidth="4" />
            <text x="285" y="40" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">B</text>
          </svg>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-400">Estimated fare</p>
            <p className="text-2xl font-extrabold text-ink-900">₹ 248.00</p>
          </div>
          <div className="text-right text-sm text-ink-500">
            <p>14.2 km</p>
            <p>~30 min</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-400 font-bold">RV</div>
          <div className="flex-1">
            <p className="text-sm font-semibold">Rohit is on the way</p>
            <p className="text-xs text-ink-500">White Dzire · DL01AB1234</p>
          </div>
          <span className="flex items-center gap-1 text-sm font-semibold">
            <Star className="h-4 w-4 fill-brand-400 text-brand-400" /> 4.9
          </span>
        </div>
      </div>
    </div>
  );
}

export function LandingPage() {
  const { hero, features, steps, drivers, finalCta } = landing;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-800">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-600" /> {hero.eyebrow}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-ink-900 sm:text-6xl">
              {hero.title}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-600">{hero.subtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register">
                <Button size="lg" fullWidth icon={<MapPinned className="h-5 w-5" />}>
                  {hero.primaryCta}
                </Button>
              </Link>
              <Link href="/register?role=driver">
                <Button size="lg" variant="secondary" fullWidth>
                  {hero.secondaryCta} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-600">
              {hero.trust.map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-ink-100 bg-ink-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            Everything you need from a ride. Nothing you don’t.
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => {
              const Icon = featureIcons[i];
              return (
                <div key={f.title} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-600">{f.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">How it works</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">Three taps to your destination</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-ink-100 p-6">
              <span className="text-5xl font-extrabold text-brand-300">0{i + 1}</span>
              <h3 className="mt-3 text-lg font-semibold text-ink-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Drivers */}
      <section className="bg-ink-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-400">For drivers</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{drivers.title}</h2>
            <p className="mt-4 max-w-lg text-lg text-ink-300">{drivers.body}</p>
            <Link href="/register?role=driver" className="mt-8 inline-block">
              <Button size="lg">
                {drivers.cta} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          <ul className="grid gap-4">
            {[BadgeCheck, MapPinned, Wallet].map((Icon, i) => (
              <li key={drivers.points[i]} className="flex items-center gap-4 rounded-2xl bg-ink-800 p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-400 text-ink-900">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-medium">{drivers.points[i]}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:py-20">
        <h2 className="text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">{finalCta.title}</h2>
        <p className="mx-auto mt-3 max-w-md text-ink-600">{finalCta.body}</p>
        <Link href="/register" className="mt-8 inline-block">
          <Button size="lg" variant="dark">
            Create free account <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </section>
    </>
  );
}
