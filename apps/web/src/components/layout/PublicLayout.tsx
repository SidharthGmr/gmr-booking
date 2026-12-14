'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/common/Logo';
import { Button } from '@/components/ui';
import { brand } from '@/content/copy';
import { homePathFor, useAuth } from '@/hooks/useAuth';

export function PublicLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-ink-100/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            {user ? (
              <Link href={homePathFor(user.role)}>
                <Button variant="dark">Go to dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost">Sign in</Button>
                </Link>
                <Link href="/register">
                  <Button>Get started</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-ink-100 bg-ink-50">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Logo />
          <p>
            © {new Date().getFullYear()} {brand.name}. {brand.tagline}.
          </p>
          <a href={`mailto:${brand.supportEmail}`} className="hover:text-ink-800">
            {brand.supportEmail}
          </a>
        </div>
      </footer>
    </div>
  );
}
