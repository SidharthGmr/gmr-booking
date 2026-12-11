'use client';

import { BRAND } from '@/data/theme.config';
import { cn } from '@/lib/utils';
import { homeUrlForRole, ROLE_LABELS, type Role } from '@cms/types';
import {
  BadgeIndianRupee,
  Car,
  CarTaxiFront,
  Gauge,
  History,
  LogOut,
  MapPinned,
  Menu,
  ReceiptText,
  Star,
  UserCircle2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, useState, type ReactNode } from 'react';
import { Avatar } from './ui';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only highlight on an exact match - otherwise the index item is lit on every child page. */
  exact?: boolean;
}

const CUSTOMER_NAV: NavItem[] = [
  { href: '/customer', label: 'Book a ride', icon: MapPinned, exact: true },
  { href: '/customer/rides', label: 'My rides', icon: History },
  { href: '/customer/payments', label: 'Payments', icon: ReceiptText },
  { href: '/customer/profile', label: 'Profile', icon: UserCircle2 },
];

const DRIVER_NAV: NavItem[] = [
  { href: '/driver', label: 'Dashboard', icon: Gauge, exact: true },
  { href: '/driver/rides', label: 'Ride history', icon: History },
  { href: '/driver/earnings', label: 'Earnings', icon: BadgeIndianRupee },
  { href: '/driver/vehicles', label: 'My vehicles', icon: Car },
  { href: '/driver/reviews', label: 'Ratings', icon: Star },
  { href: '/driver/profile', label: 'Profile', icon: UserCircle2 },
];

/**
 * The shell around the rider and driver portals.
 *
 * It is chrome, not a gate: `src/middleware.ts` decides who may open these routes and the
 * API checks again on every call. Hiding a link here is a courtesy to the user, never a
 * permission - a driver who types `/customer` is stopped by the middleware, not by this.
 */
export function PortalShell({ nav, children }: { nav: 'customer' | 'driver'; children: ReactNode }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = nav === 'driver' ? DRIVER_NAV : CUSTOMER_NAV;
  const role = (session?.user?.role ?? '') as Role;
  const name = session?.user?.name ?? 'Signed in';
  const email = session?.user?.email ?? '';
  const home = homeUrlForRole(role);

  const isActive = (item: NavItem) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`));

  const sidebar = (
    <div className="flex h-full flex-col bg-ink-900 text-ink-200">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href={home} className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white">
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-400 text-ink-900">
            <CarTaxiFront className="h-5 w-5" />
          </span>
          {BRAND.name}
        </Link>
        <button className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-800 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>

      <p className="px-5 pb-2 pt-4 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
        {ROLE_LABELS[role] ?? 'Account'} menu
      </p>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {items.map((item) => (
          <Fragment key={item.href}>
            <Link
              href={item.href}
              onClick={() => setMobileOpen(false)}
              aria-current={isActive(item) ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive(item) ? 'bg-brand-400 text-ink-900' : 'text-ink-300 hover:bg-ink-800 hover:text-white'
              )}
            >
              <item.icon className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          </Fragment>
        ))}
      </nav>

      <div className="border-t border-ink-800 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{name}</p>
            {email ? <p className="truncate text-xs text-ink-400">{email}</p> : null}
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="rounded-lg p-2 text-ink-400 hover:bg-ink-800 hover:text-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ink-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[900] lg:hidden">
          <div className="absolute inset-0 bg-ink-950/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72">{sidebar}</aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-ink-100 bg-white/85 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-ink-600 hover:bg-ink-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <Link href={home} className="flex items-center gap-2 font-extrabold text-ink-900 lg:hidden">
            <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-400 text-ink-900">
              <CarTaxiFront className="h-4 w-4" />
            </span>
            {BRAND.name}
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-ink-500 sm:inline">
              Hi, <span className="font-semibold text-ink-800">{name.split(' ')[0]}</span>
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
