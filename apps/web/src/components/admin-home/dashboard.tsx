'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/components/taxi/format';
import { useAdminDashboard } from '@/hooks/service-hooks/useReportService';
import { useGetAllContactMessages } from '@/hooks/service-hooks/useContactMessageService';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { cn } from '@/lib/utils';
import { AdminDashboardDto } from '@cms/types';
import {
  CalendarCheck,
  CarFront,
  CarTaxiFront,
  FileText,
  Images,
  Inbox,
  Newspaper,
  Route,
  ShieldCheck,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';

/**
 * The admin landing page for a fleet business: today's operation first (bookings, trips on the
 * road, cash, drivers online), the 14-day pulse, then the slower-moving facts - fleet size,
 * people, ratings - and a short strip for the website content tools.
 *
 * Everything comes from the one `/reports/dashboard` call; only the inbox count has its own
 * query, fetched with `recordPerPage: 1` so the payload is a single row.
 */

function StatTile({
  label,
  value,
  sub,
  href,
  icon: Icon,
  loading,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  href: string;
  icon: typeof Route;
  loading: boolean;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      {loading ? <Skeleton className="mt-1 h-7 w-16" /> : <p className="mt-0.5 text-2xl font-extrabold text-foreground">{value}</p>}
      {sub && !loading ? <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p> : null}
    </Link>
  );
}

/** A label/value line inside the narrow cards. */
function FactRow({ label, value, href, loading, tone }: { label: string; value: ReactNode; href?: string; loading: boolean; tone?: 'attention' }) {
  const body = (
    <>
      <span className="text-sm text-muted-foreground">{label}</span>
      {loading ? (
        <Skeleton className="h-5 w-10" />
      ) : (
        <span className={cn('text-sm font-bold', tone === 'attention' ? 'text-brand-800 dark:text-brand-300' : 'text-foreground')}>{value}</span>
      )}
    </>
  );
  return href ? (
    <Link href={href} className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/50">
      {body}
    </Link>
  ) : (
    <div className="flex items-center justify-between gap-3 px-2 py-1.5">{body}</div>
  );
}

/**
 * Bookings created per day, last 14 days. One series, so the bars wear the `primary` token
 * (already contrast-verified against the card in both themes) and there is no legend; the
 * per-day tooltip carries the completed/cancelled split instead of a second axis.
 */
function ActivityChart({ activity }: { activity: AdminDashboardDto['activity'] }) {
  const max = Math.max(1, ...activity.map((point) => point.created));
  const peakIndex = activity.reduce((best, point, index) => (point.created > activity[best].created ? index : best), 0);
  const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  return (
    <div>
      <div className="flex h-40 items-end gap-[3px]" role="img" aria-label={`Bookings per day for the last 14 days, highest ${max}`}>
        {activity.map((point, index) => (
          <div key={point.date} className="group relative flex h-full flex-1 flex-col justify-end">
            {/* Hit target is the full column, not the bar, so a 1-booking day is still hoverable. */}
            <div
              className={cn('rounded-t bg-primary transition-opacity group-hover:opacity-80', point.created === 0 && 'bg-muted-foreground/20')}
              style={{ height: `${Math.max(point.created === 0 ? 2 : 4, (point.created / max) * 100)}%` }}
            />
            {index === peakIndex && max > 0 && (
              <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-bold text-foreground">{max}</span>
            )}
            <div
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md group-hover:block"
            >
              <span className="font-semibold">{dayLabel(point.date)}</span> · {point.created} booked
              <span className="text-muted-foreground">
                {' '}
                · {point.completed} done · {point.cancelled} cancelled
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
        <span>{activity.length > 0 ? dayLabel(activity[0].date) : ''}</span>
        <span>{activity.length > 0 ? dayLabel(activity[activity.length - 1].date) : ''}</span>
      </div>
    </div>
  );
}

const CONTENT_LINKS = [
  { label: 'Posts', href: '/admin/posts/', icon: Newspaper },
  { label: 'Pages', href: '/admin/pages/', icon: FileText },
  { label: 'Media', href: '/admin/media/', icon: Images },
];

export default function AdminDashboard() {
  const { currentUser } = useGetCurrentUser();
  const dashboard = useAdminDashboard();
  const messages = useGetAllContactMessages({ page: 1, recordPerPage: 1 });

  const data = dashboard.data?.data?.data;
  const loading = dashboard.isLoading;
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {currentUser?.name ? `Welcome back, ${currentUser.name}` : 'Welcome back'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{today} · here is the fleet right now.</p>
      </div>

      {dashboard.isError ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm font-semibold text-destructive">Could not load the dashboard</p>
            <button onClick={() => dashboard.refetch()} className="mt-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
              Try again
            </button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label="Bookings today" value={data?.bookings.today ?? 0} href="/admin/bookings/" icon={CalendarCheck} loading={loading} />
            <StatTile
              label="Active trips"
              value={data?.bookings.active ?? 0}
              sub="requested, assigned or on the road"
              href="/admin/bookings/"
              icon={Route}
              loading={loading}
            />
            <StatTile
              label="Cash collected"
              value={formatMoney(data?.payments.collected ?? 0)}
              sub={`${formatMoney(data?.payments.outstanding ?? 0)} outstanding`}
              href="/admin/payments/"
              icon={Wallet}
              loading={loading}
            />
            <StatTile
              label="Drivers online"
              value={data?.drivers.online ?? 0}
              sub={`of ${data?.drivers.verified ?? 0} verified`}
              href="/admin/drivers/"
              icon={CarTaxiFront}
              loading={loading}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Bookings, last 14 days</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-40 w-full" />
                ) : (
                  <ActivityChart activity={data?.activity ?? []} />
                )}
                <div className="mt-4 grid grid-cols-3 gap-2 border-t pt-4 text-center">
                  {(
                    [
                      { label: 'All time', value: data?.bookings.total },
                      { label: 'Completed', value: data?.bookings.completed },
                      { label: 'Cancelled', value: data?.bookings.cancelled },
                    ] as const
                  ).map((fact) => (
                    <div key={fact.label}>
                      {loading ? (
                        <Skeleton className="mx-auto h-6 w-12" />
                      ) : (
                        <p className="text-lg font-extrabold text-foreground">{fact.value ?? 0}</p>
                      )}
                      <p className="text-xs text-muted-foreground">{fact.label}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CarFront className="h-4 w-4 text-primary" /> Fleet
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-0.5">
                  <FactRow label="Cabs on the platform" value={`${data?.fleet.activeVehicles ?? 0} of ${data?.fleet.vehicles ?? 0} active`} href="/admin/vehicles/" loading={loading} />
                  <FactRow label="Cab classes" value={data?.fleet.vehicleTypes ?? 0} href="/admin/vehicle-types/" loading={loading} />
                  <FactRow
                    label="Drivers awaiting verification"
                    value={data?.drivers.pending ?? 0}
                    href="/admin/drivers/"
                    loading={loading}
                    tone={data?.drivers.pending ? 'attention' : undefined}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="h-4 w-4 text-primary" /> People
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-0.5">
                  <FactRow label="Customers" value={data?.customers.total ?? 0} href="/admin/users/" loading={loading} />
                  <FactRow label="New this month" value={data?.customers.newThisMonth ?? 0} loading={loading} />
                  <FactRow label="Drivers" value={data?.drivers.total ?? 0} href="/admin/drivers/" loading={loading} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Star className="h-4 w-4 text-primary" /> Service quality
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-0.5">
                  <FactRow
                    label="Average rating"
                    value={data?.reviews.averageRating != null ? `${data.reviews.averageRating.toFixed(1)} / 5` : 'No ratings yet'}
                    href="/admin/reviews/"
                    loading={loading}
                  />
                  <FactRow label="Reviews" value={data?.reviews.total ?? 0} href="/admin/reviews/" loading={loading} />
                </CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-primary" /> Website &amp; inbox
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/admin/contact-messages/"
                className="flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Inbox className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  {messages.isLoading ? (
                    <Skeleton className="h-5 w-10" />
                  ) : (
                    <span className="block text-sm font-bold text-foreground">{messages.data?.data?.data?.totalRecord ?? 0}</span>
                  )}
                  <span className="block text-xs text-muted-foreground">contact messages</span>
                </span>
              </Link>
              {CONTENT_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-colors hover:border-primary/40 hover:bg-muted/40"
                >
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <link.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-foreground">{link.label}</span>
                    <span className="block text-xs text-muted-foreground">manage site {link.label.toLowerCase()}</span>
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
