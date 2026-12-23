'use client';

import { cn } from '@/lib/utils';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import Logo from '../common/Logo';

interface AuthLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: ReactNode;
  aside?: { title: string; points: string[] };
  contentClassName?: string;
}

export default function AuthLayout({ title, subtitle, children, aside, contentClassName }: AuthLayoutProps) {
  return (
    <main className={cn('relative isolate flex min-h-svh flex-col overflow-hidden bg-background')}>
      <div className={cn('grid min-h-screen', aside && 'lg:grid-cols-[1fr_1.1fr]')}>
        {aside ? (
          <div className="relative hidden overflow-hidden bg-ink-900 lg:block">
            <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl" />
            <div className="absolute -bottom-32 left-10 h-96 w-96 rounded-full bg-brand-400/10 blur-3xl" />
            <div className="relative flex h-full flex-col justify-center px-16 text-white">
              {/* The lime cut: the teal lockup vanishes against bg-ink-900. */}
              <Link
                href="/"
                aria-label="Go to homepage"
                className="mb-10 w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              >
                <Logo tone="brand" className="h-auto w-64" />
              </Link>
              <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight">{aside.title}</h2>
              <ul className="mt-8 space-y-4">
                {aside.points.map((p) => (
                  <li key={p} className="flex items-center gap-3 text-ink-200">
                    <CheckCircle2 className="h-5 w-5 text-brand-400" /> {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
        <div className="flex flex-col px-4 py-8 sm:px-10">
          <div className={cn('mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-5', contentClassName)}>
            {title ? <h1 className="text-3xl font-bold tracking-tight text-ink-900">{title}</h1> : null}
            {subtitle ? <p className="mt-2 text-sm text-ink-500">{subtitle}</p> : null}
            <div className={cn(title || subtitle ? 'mt-2' : null)}>{children}</div>
          </div>
        </div>
      </div>
    </main>
  );
}
