'use client';

import Logo from '@/components/common/Logo';
import { useTranslations } from '@/i18n/locale-provider';
import { ArrowLeft, LifeBuoy, MapPin } from 'lucide-react';
import Link from 'next/link';

/**
 * The 404 screen.
 *
 * A client component so it can read the language the visitor chose - the locale lives in a
 * context, not the URL, so a server component cannot see it. `not-found.tsx` stays a server
 * component around this one and keeps the metadata, which is where the noindex has to be.
 *
 * It is deliberately dark, like the homepage's booking band and the footer: a wrong turn
 * should look like part of the product rather than a bare error. The three exits are the
 * ones that actually help - the way home, the thing people came to do, and a person to ask.
 */

/**
 * The zero in 404, as a wheel.
 *
 * Cheaper than an illustration and it carries the product in one glyph: the two 4s are text
 * and scale with the type, so the lockup holds together from a phone to a desktop.
 */
function WheelZero({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="0">
      <g aria-hidden="true">
        {/* Tyre */}
        <circle cx="60" cy="60" r="54" className="fill-ink-800" />
        <circle cx="60" cy="60" r="54" className="fill-none stroke-ink-700" strokeWidth="4" />
        {/* Rim and spokes turn as one, so the tyre stays put under them. */}
        <g className="gw-wheel">
          <circle cx="60" cy="60" r="38" className="fill-ink-950 stroke-brand-400" strokeWidth="3" />
          {[0, 45, 90, 135].map((angle) => (
            <line
              key={angle}
              x1="60"
              y1="26"
              x2="60"
              y2="94"
              className="stroke-brand-400/70"
              strokeWidth="5"
              strokeLinecap="round"
              transform={`rotate(${angle} 60 60)`}
            />
          ))}
          <circle cx="60" cy="60" r="11" className="fill-brand-400" />
        </g>
      </g>
    </svg>
  );
}

export default function NotFoundScreen() {
  const t = useTranslations();

  const exits = [
    { href: '/', label: t('notFound.home'), icon: ArrowLeft, primary: true },
    { href: '/#book', label: t('notFound.book'), icon: MapPin, primary: false },
    { href: '/contact-us', label: t('notFound.contact'), icon: LifeBuoy, primary: false },
  ];

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-ink-950 via-ink-900 to-ink-800 px-4 py-16 text-center">
      {/* Two soft lights, the same pair the fleet screens open with. */}
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-ink-500/30 blur-3xl" />

      <div className="relative w-full max-w-xl">
        <Link href="/" className="inline-block" aria-label={t('notFound.home')}>
          <Logo width={190} logoType="logo" tone="light" />
        </Link>

        <div className="mt-10 flex items-center justify-center gap-2 sm:gap-3" aria-label={t('notFound.code')} role="img">
          <span aria-hidden className="text-[5.5rem] font-black leading-none tracking-tighter text-white sm:text-[7rem]">
            4
          </span>
          <WheelZero className="h-[5.5rem] w-[5.5rem] sm:h-[7rem] sm:w-[7rem]" />
          <span aria-hidden className="text-[5.5rem] font-black leading-none tracking-tighter text-white sm:text-[7rem]">
            4
          </span>
        </div>

        {/* The road the page is not on. */}
        <div aria-hidden className="mx-auto mt-6 h-px w-48 bg-gradient-to-r from-transparent via-brand-400/50 to-transparent" />

        <h1 className="mt-8 text-balance text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{t('notFound.title')}</h1>
        <p className="mx-auto mt-3 mb-0 max-w-md text-pretty text-sm leading-relaxed text-ink-300 sm:text-base">{t('notFound.body')}</p>

        <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          {exits.map(({ href, label, icon: Icon, primary }) => (
            <Link
              key={href}
              href={href}
              className={
                primary
                  ? 'inline-flex items-center justify-center gap-2 rounded-xl bg-brand-400 px-5 py-3 text-sm font-bold text-ink-950 shadow-lift transition hover:bg-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900'
                  : 'inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900'
              }
            >
              <Icon aria-hidden className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
