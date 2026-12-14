'use client';

import type { UserRole } from '@taxi/shared';
import {
  BadgeIndianRupee,
  CalendarRange,
  Car,
  CarTaxiFront,
  ClipboardList,
  Gauge,
  History,
  IdCard,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  ReceiptText,
  Star,
  Tag,
  UserCircle2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, useState, type ReactNode } from 'react';
import { Logo } from '@/components/common/Logo';
import { AvailabilityBadge } from '@/components/common/StatusBadge';
import { Avatar } from '@/components/ui';
import { AlertBell } from './AlertBell';
import { ConnectionPill } from './ConnectionPill';
import { homePathFor, useAuth } from '@/hooks/useAuth';
import { useMyDriverProfile } from '@/hooks/service-hooks/useDriverService';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  /** Renders a small group heading above this item. */
  section?: string;
}

const NAV: Record<UserRole, NavItem[]> = {
  CUSTOMER: [
    { to: '/customer', label: 'Book a ride', icon: MapPinned, end: true },
    { to: '/customer/rides', label: 'My rides', icon: History },
    { to: '/customer/payments', label: 'Payments', icon: ReceiptText },
    { to: '/customer/profile', label: 'Profile', icon: UserCircle2 },
  ],
  DRIVER: [
    { to: '/driver', label: 'Dashboard', icon: Gauge, end: true },
    { to: '/driver/rides', label: 'Ride history', icon: History },
    { to: '/driver/earnings', label: 'Earnings', icon: BadgeIndianRupee },
    { to: '/driver/vehicles', label: 'My vehicles', icon: Car },
    { to: '/driver/reviews', label: 'Ratings', icon: Star },
    { to: '/driver/profile', label: 'Profile', icon: UserCircle2 },
  ],
  AGENT: [
    { to: '/agent', label: 'My bookings', icon: CalendarRange, end: true },
    { to: '/agent/cars', label: 'My cars', icon: Car },
    { to: '/agent/drivers', label: 'My drivers', icon: IdCard },
    { to: '/agent/profile', label: 'Profile', icon: UserCircle2 },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/bookings', label: 'Bookings', icon: ClipboardList },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    { to: '/admin/drivers', label: 'Drivers', icon: CarTaxiFront },
    { to: '/admin/vehicles', label: 'Vehicles', icon: Car },
    { to: '/admin/fare-rules', label: 'Fare rules', icon: Tag },
    { to: '/admin/payments', label: 'Payments', icon: ReceiptText },
    { to: '/admin/reviews', label: 'Ratings & feedback', icon: Star },
    { to: '/admin/fleet/bookings', label: 'Fleet bookings', icon: CalendarRange, section: 'Own fleet' },
    { to: '/admin/fleet/cars', label: 'Fleet cars', icon: Car },
    { to: '/admin/fleet/drivers', label: 'Fleet drivers', icon: IdCard },
  ],
};

const ROLE_LABEL: Record<UserRole, string> = {
  CUSTOMER: 'Rider',
  DRIVER: 'Driver',
  AGENT: 'Agent',
  ADMIN: 'Administrator',
};

function DriverStatusPill() {
  const { data } = useMyDriverProfile();
  return <AvailabilityBadge status={data?.availability?.status} />;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const pathname = usePathname() ?? '';
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!user) return null;

  /** NavLink-style active check: exact match for `end` items, prefix match otherwise. */
  const isActive = (to: string, end?: boolean) =>
    end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);

  const items = NAV[user.role];

  const sidebar = (
    <div className="flex h-full flex-col bg-ink-900 text-ink-200">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo to={homePathFor(user.role)} light />
        <button
          className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-800 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <p className="px-5 pb-2 pt-4 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
        {ROLE_LABEL[user.role]} menu
      </p>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {items.map(({ to, label, icon: Icon, end, section }) => (
          <Fragment key={to}>
            {section && (
              <p className="px-2 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                {section}
              </p>
            )}
            <Link
              href={to}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive(to, end)
                  ? 'bg-brand-400 text-ink-900'
                  : 'text-ink-300 hover:bg-ink-800 hover:text-white',
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </Link>
          </Fragment>
        ))}
      </nav>
      <div className="border-t border-ink-800 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-ink-400">{user.email}</p>
          </div>
          <button
            onClick={() => signOut()}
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
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[900] lg:hidden">
          <div className="absolute inset-0 bg-ink-950/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-fade-in">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-ink-100 bg-white/85 px-4 backdrop-blur sm:px-6">
          <button
            className="rounded-lg p-2 text-ink-600 hover:bg-ink-100 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="lg:hidden">
            <Logo to={homePathFor(user.role)} />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <ConnectionPill />
            {user.role === 'DRIVER' && <DriverStatusPill />}
            {user.role === 'ADMIN' && <AlertBell />}
            <span className="hidden text-sm text-ink-500 sm:inline">
              Hi, <span className="font-semibold text-ink-800">{user.name.split(' ')[0]}</span>
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
