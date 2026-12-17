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
  ChevronRight,
  FileText,
  Images,
  Inbox,
  Layers,
  Newspaper,
  Route,
  ShieldAlert,
  ShieldCheck,
  Star,
  TrendingDown,
  TrendingUp,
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

/** The focus treatment every interactive surface on this page shares. */
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** The dashboard's card chrome: the shared Card default padding is zeroed so header/content own the rhythm. */
const CARD_CHROME = 'border border-border/70 bg-card p-0 shadow-card';

/** A small tinted icon chip used in card titles, so every section opens the same way. */
function TitleIcon({ icon: Icon }: { icon: typeof Route }) {
  return (
    <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-inset ring-primary/15">
      <Icon className="h-4 w-4" />
    </span>
  );
}

/**
 * A stat tile with the brand's gradient treatment: `featured` wears the black field with the
 * yellow glow (the row's anchor), the rest a warm wash that deepens on hover. Decoration only -
 * the same label/value/sub and link as always.
 */
function StatTile({
  label,
  value,
  sub,
  href,
  icon: Icon,
  loading,
  featured,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  href: string;
  icon: typeof Route;
  loading: boolean;
  featured?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'group relative overflow-hidden rounded-2xl border p-5 shadow-card transition-all duration-200 hover:shadow-lift motion-safe:hover:-translate-y-0.5',
        featured
          ? 'border-ink-800 bg-gradient-to-br from-ink-900 via-ink-800 to-ink-950 ring-1 ring-inset ring-white/10'
          : 'border-border/70 bg-gradient-to-br from-brand-50 via-card to-card hover:border-brand-400/50',
        FOCUS_RING
      )}
    >
      {/* The gradient glow: a soft brand-yellow blob that brightens as the tile is hovered. */}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full blur-2xl transition-opacity duration-300',
          featured ? 'bg-brand-400/30' : 'bg-brand-400/20 opacity-70 group-hover:opacity-100'
        )}
      />
      {/* Oversized watermark of the same icon: pure decoration, so it never carries meaning the chip doesn't. */}
      <Icon
        aria-hidden
        className={cn(
          'pointer-events-none absolute -bottom-4 -right-4 h-20 w-20 transition-transform duration-300 motion-safe:group-hover:scale-110',
          featured ? 'text-white/[0.06]' : 'text-ink-900/[0.05]'
        )}
      />
      <span
        aria-hidden
        className={cn(
          'relative flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset transition-colors duration-200',
          featured
            ? 'bg-brand-400 text-ink-900 ring-brand-300/60'
            : 'bg-brand-400/20 text-foreground ring-brand-400/30 group-hover:bg-brand-400 group-hover:text-ink-900'
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <p className={cn('relative mt-4 text-xs font-semibold uppercase tracking-wide', featured ? 'text-ink-300' : 'text-muted-foreground')}>{label}</p>
      {loading ? (
        <Skeleton className={cn('relative mt-1 h-7 w-16', featured && 'bg-ink-700')} />
      ) : (
        <p className={cn('relative mt-0.5 text-2xl font-extrabold tracking-tight', featured ? 'text-white' : 'text-foreground')}>{value}</p>
      )}
      {sub && !loading ? <p className={cn('relative mt-0.5 text-xs', featured ? 'text-ink-400' : 'text-muted-foreground')}>{sub}</p> : null}
    </Link>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Fleet / People / Service quality - three insight cards, each built around one picture of its
 * number instead of a list of label/value rows: a utilisation ring for the fleet, a customers-vs-
 * drivers split bar for the people, a proportional star row for the rating. All of it is derived
 * from the same dashboard payload; the links are the same screens the old rows pointed at.
 * ---------------------------------------------------------------------------------------------- */

/** The shared shell: a brand hairline on top, a linked header, and a body the card fills itself. */
function InsightCard({ title, icon, href, children }: { title: string; icon: typeof Route; href: string; children: ReactNode }) {
  return (
    <section className="relative flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br from-brand-50/70 via-card to-card shadow-card">
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary via-brand-400 to-transparent opacity-70" />
      <span aria-hidden className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-brand-400/10 blur-3xl" />
      <Link
        href={href}
        className={cn('group flex items-center gap-2.5 rounded-t-2xl px-5 pb-3 pt-5 transition-colors hover:bg-muted/40', FOCUS_RING)}
      >
        <TitleIcon icon={icon} />
        <h2 className="min-w-0 flex-1 truncate text-base font-bold tracking-tight text-foreground">{title}</h2>
        <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform motion-safe:group-hover:translate-x-0.5" />
      </Link>
      <div className="flex flex-1 flex-col px-5 pb-5">{children}</div>
    </section>
  );
}

/** A small pill link for a secondary fact; `attention` wears the brand tint for things needing action. */
function QuickChip({ href, icon: Icon, children, tone }: { href: string; icon: typeof Route; children: ReactNode; tone?: 'attention' }) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
        tone === 'attention'
          ? 'border-brand-400/40 bg-brand-400/10 text-brand-800 hover:bg-brand-400/20 dark:text-brand-300'
          : 'border-border/70 bg-muted/40 text-foreground hover:border-primary/40 hover:bg-muted',
        FOCUS_RING
      )}
    >
      <Icon aria-hidden className="h-3.5 w-3.5 shrink-0 opacity-70" />
      {children}
    </Link>
  );
}

/** Fleet: a conic-gradient utilisation ring (decorative - the text beside it carries the numbers). */
function FleetCard({ fleet, pendingDrivers, loading }: { fleet?: AdminDashboardDto['fleet']; pendingDrivers?: number; loading: boolean }) {
  const active = fleet?.activeVehicles ?? 0;
  const total = fleet?.vehicles ?? 0;
  const pct = total > 0 ? Math.round((active / total) * 100) : 0;
  const pending = pendingDrivers ?? 0;

  return (
    <InsightCard title="Fleet" icon={CarFront} href="/admin/vehicles/">
      {loading ? (
        <Skeleton className="h-16 w-full" />
      ) : (
        <div className="flex items-center gap-4">
          <div
            aria-hidden
            className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
            style={{ background: `conic-gradient(hsl(var(--primary)) ${pct}%, hsl(var(--muted)) 0)` }}
          >
            <span className="absolute inset-[5px] rounded-full bg-card" />
            <span className="relative text-xs font-extrabold tabular-nums text-foreground">{pct}%</span>
          </div>
          <div className="min-w-0">
            <p className="mb-0 text-2xl font-extrabold tabular-nums tracking-tight text-foreground">
              {active} <span className="text-sm font-semibold text-muted-foreground">of {total}</span>
            </p>
            <p className="mb-0 text-xs text-muted-foreground">cabs active on the platform</p>
          </div>
        </div>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <QuickChip href="/admin/vehicle-types/" icon={Layers}>
          {loading ? <Skeleton className="h-3.5 w-14" /> : <>{fleet?.vehicleTypes ?? 0} cab classes</>}
        </QuickChip>
        <QuickChip href="/admin/drivers/" icon={ShieldAlert} tone={pending > 0 ? 'attention' : undefined}>
          {loading ? <Skeleton className="h-3.5 w-14" /> : <>{pending} awaiting verification</>}
        </QuickChip>
      </div>
    </InsightCard>
  );
}

/** People: one headline for the customer base, and a split bar showing customers next to drivers. */
function PeopleCard({
  customers,
  driversTotal,
  loading,
}: {
  customers?: AdminDashboardDto['customers'];
  driversTotal?: number;
  loading: boolean;
}) {
  const customerCount = customers?.total ?? 0;
  const newThisMonth = customers?.newThisMonth ?? 0;
  const driverCount = driversTotal ?? 0;
  const combined = customerCount + driverCount;
  const customerPct = combined > 0 ? (customerCount / combined) * 100 : 50;

  return (
    <InsightCard title="People" icon={Users} href="/admin/users/">
      {loading ? (
        <Skeleton className="h-16 w-full" />
      ) : (
        <>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <p className="mb-0 text-2xl font-extrabold tabular-nums tracking-tight text-foreground">{customerCount}</p>
            <p className="mb-0 text-xs text-muted-foreground">customers</p>
            {newThisMonth > 0 && (
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
                <TrendingUp aria-hidden className="h-3 w-3" /> +{newThisMonth} this month
              </span>
            )}
          </div>
          {/* The split is decorative; the legend below carries both counts as links. */}
          <div aria-hidden className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <span className="bg-primary" style={{ width: `${customerPct}%` }} />
            <span className="bg-brand-400" style={{ width: `${100 - customerPct}%` }} />
          </div>
        </>
      )}
      <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
        <Link href="/admin/users/" className={cn('flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60', FOCUS_RING)}>
          <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-primary" />
          <span className="min-w-0">
            {loading ? <Skeleton className="h-4 w-8" /> : <span className="block text-sm font-bold tabular-nums leading-none text-foreground">{customerCount}</span>}
            <span className="mt-0.5 block text-[11px] text-muted-foreground">customers</span>
          </span>
        </Link>
        <Link href="/admin/drivers/" className={cn('flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60', FOCUS_RING)}>
          <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-brand-400" />
          <span className="min-w-0">
            {loading ? <Skeleton className="h-4 w-8" /> : <span className="block text-sm font-bold tabular-nums leading-none text-foreground">{driverCount}</span>}
            <span className="mt-0.5 block text-[11px] text-muted-foreground">drivers</span>
          </span>
        </Link>
      </div>
    </InsightCard>
  );
}

/** Five stars filled to the exact rating: a muted row underneath, a clipped filled row on top. */
function Stars({ rating }: { rating: number }) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span aria-hidden className="relative mt-2 inline-flex w-max">
      <span className="flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="h-5 w-5 text-border" />
        ))}
      </span>
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>
        <span className="flex w-max gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="h-5 w-5 fill-warning text-warning" />
          ))}
        </span>
      </span>
    </span>
  );
}

/** Service quality: the rating as the hero, stars as its picture, the review count as the proof. */
// Kept for when the card returns to the grid (its render below is commented out); the
// underscore keeps the unused-var rule satisfied in the meantime.
function _QualityCard({ reviews, loading }: { reviews?: AdminDashboardDto['reviews']; loading: boolean }) {
  const rating = reviews?.averageRating;
  const total = reviews?.total ?? 0;

  return (
    <InsightCard title="Service quality" icon={Star} href="/admin/reviews/">
      {loading ? (
        <Skeleton className="h-16 w-full" />
      ) : rating != null ? (
        <>
          <div className="flex items-baseline gap-1.5">
            <p className="mb-0 text-3xl font-extrabold tabular-nums tracking-tight text-foreground">{rating.toFixed(1)}</p>
            <span className="text-sm font-semibold text-muted-foreground">/ 5</span>
          </div>
          <Stars rating={rating} />
        </>
      ) : (
        <>
          <p className="mb-0 text-sm font-semibold text-foreground">No ratings yet</p>
          <Stars rating={0} />
        </>
      )}
      <div className="mt-auto pt-3">
        <Link href="/admin/reviews/" className={cn('rounded text-xs font-semibold text-primary underline-offset-4 hover:underline', FOCUS_RING)}>
          {loading ? <Skeleton className="h-3.5 w-24" /> : <>based on {total} review{total === 1 ? '' : 's'}</>}
        </Link>
      </div>
    </InsightCard>
  );
}

/* ------------------------------------------------------------------------------------------------
 * "Bookings, last 14 days" - a self-contained section built around the one `activity` series the
 * dashboard call already returns. Everything below is derived display: the period total, the
 * week-over-week badge (first 7 days vs last 7), the axis scale and the peak marker all come from
 * the same array; no extra request is made.
 * ---------------------------------------------------------------------------------------------- */

const shortDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const narrowWeekday = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'narrow' });

/** Up/down/flat vs the previous week, as a quiet pill. Hidden while there is nothing to compare. */
function TrendBadge({ activity }: { activity: AdminDashboardDto['activity'] }) {
  const half = Math.floor(activity.length / 2);
  const prev = activity.slice(0, half).reduce((sum, point) => sum + point.created, 0);
  const recent = activity.slice(half).reduce((sum, point) => sum + point.created, 0);
  if (prev === 0 && recent === 0) return null;

  const up = recent >= prev;
  const label = prev === 0 ? 'New' : `${up ? '+' : ''}${Math.round(((recent - prev) / prev) * 100)}%`;
  const Icon = up ? TrendingUp : TrendingDown;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
        up ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
      )}
      title="Last 7 days compared with the 7 before"
    >
      <Icon aria-hidden className="h-3.5 w-3.5" />
      {label}
      <span className="sr-only">versus the previous week</span>
    </span>
  );
}

/** The plot: a left value gutter, dashed quarter gridlines, one column per day, weekday ticks. */
function BookingsPlot({ activity }: { activity: AdminDashboardDto['activity'] }) {
  const max = Math.max(1, ...activity.map((point) => point.created));
  const peakIndex = activity.reduce((best, point, index) => (point.created > activity[best].created ? index : best), 0);
  const total = activity.reduce((sum, point) => sum + point.created, 0);

  return (
    <div>
      <div className="flex gap-2">
        {/* Value gutter: the scale the gridlines mark, so the bars are readable without hovering. */}
        <div aria-hidden className="flex h-44 w-8 shrink-0 flex-col justify-between pt-4 text-right text-[10px] tabular-nums leading-none text-muted-foreground">
          <span>{max}</span>
          <span>{Math.round(max / 2)}</span>
          <span>0</span>
        </div>

        <div
          className="relative h-44 min-w-0 flex-1 pt-4"
          role="img"
          aria-label={`Bookings per day for the last 14 days: ${total} in total, peaking at ${max} on ${activity.length > 0 ? shortDate(activity[peakIndex].date) : ''
            }`}
        >
          {/* Quarter gridlines under the bars; the baseline is solid. */}
          {[25, 50, 75, 100].map((pct) => (
            <div key={pct} aria-hidden className="absolute inset-x-0 border-t border-dashed border-border/50" style={{ bottom: `calc((100% - 1rem) * ${pct / 100})` }} />
          ))}
          <div aria-hidden className="absolute inset-x-0 bottom-0 border-t border-border" />

          <div className="relative flex h-full items-end gap-1 sm:gap-1.5">
            {activity.map((point, index) => (
              <div key={point.date} className="group relative flex h-full flex-1 items-end justify-center">
                {/* Hit target is the full column, not the bar, so a 1-booking day is still hoverable. */}
                <div
                  className={cn(
                    'w-full max-w-[26px] rounded-t-md bg-gradient-to-t from-primary to-primary/60 transition-opacity group-hover:opacity-80',
                    point.created === 0 && 'bg-none bg-muted-foreground/20'
                  )}
                  style={{ height: `${Math.max(point.created === 0 ? 2 : 4, (point.created / max) * 100)}%` }}
                />
                {index === peakIndex && max > 0 && (
                  <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1.5 py-px text-[10px] font-bold tabular-nums text-primary-foreground">
                    {max}
                  </span>
                )}
                <div
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md group-hover:block"
                >
                  <span className="font-semibold">{shortDate(point.date)}</span> · {point.created} booked
                  <span className="text-muted-foreground">
                    {' '}
                    · {point.completed} done · {point.cancelled} cancelled
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weekday ticks line up under their columns; today (the last column) is emphasised. */}
      <div aria-hidden className="ml-10 mt-1.5 flex gap-1 sm:gap-1.5">
        {activity.map((point, index) => (
          <span
            key={point.date}
            className={cn('flex-1 text-center text-[10px] uppercase', index === activity.length - 1 ? 'font-bold text-foreground' : 'text-muted-foreground')}
          >
            {narrowWeekday(point.date)}
          </span>
        ))}
      </div>
      <div className="ml-10 mt-0.5 flex justify-between text-[10px] text-muted-foreground">
        <span>{activity.length > 0 ? shortDate(activity[0].date) : ''}</span>
        <span>{activity.length > 0 ? `today, ${shortDate(activity[activity.length - 1].date)}` : ''}</span>
      </div>
    </div>
  );
}

function BookingsTrendSection({
  activity,
  bookings,
  loading,
}: {
  activity: AdminDashboardDto['activity'];
  bookings?: AdminDashboardDto['bookings'];
  loading: boolean;
}) {
  const total = activity.reduce((sum, point) => sum + point.created, 0);
  const average = activity.length > 0 ? total / activity.length : 0;
  const empty = !loading && (activity.length === 0 || total === 0);

  const facts = [
    { label: 'All time', value: bookings?.total, tone: 'text-foreground', dot: 'bg-primary' },
    { label: 'Completed', value: bookings?.completed, tone: 'text-success', dot: 'bg-success' },
    { label: 'Cancelled', value: bookings?.cancelled, tone: 'text-destructive', dot: 'bg-destructive' },
  ] as const;

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card lg:col-span-2">
      {/* Header: title + the period's own summary on the left, the week-over-week badge and exit link on the right. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border/70 px-5 py-4">
        <TitleIcon icon={TrendingUp} />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold tracking-tight text-foreground">Bookings, last 14 days</h2>
          {loading ? (
            <Skeleton className="mt-1 h-3.5 w-40" />
          ) : (
            <p className="mb-0 text-xs text-muted-foreground">
              {total} booked · {average.toFixed(1)} a day on average
            </p>
          )}
        </div>
        {!loading && <TrendBadge activity={activity} />}
        <Link href="/admin/bookings/" className={cn('shrink-0 rounded text-xs font-semibold text-primary underline-offset-4 hover:underline', FOCUS_RING)}>
          View all
        </Link>
      </div>

      {/* Plot area */}
      <div className="flex-1 px-5 pb-3 pt-4">
        {loading ? (
          <Skeleton className="h-44 w-full" />
        ) : empty ? (
          <div className="flex h-44 flex-col items-center justify-center gap-2 text-center">
            <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <CalendarCheck className="h-5 w-5" />
            </span>
            <p className="mb-0 text-sm font-semibold text-foreground">No bookings yet in this period</p>
            <p className="mb-0 text-xs text-muted-foreground">New bookings will chart here day by day.</p>
          </div>
        ) : (
          <BookingsPlot activity={activity} />
        )}
      </div>

      {/* Lifetime footer: the same three counts the business tracks, each wearing its series dot. */}
      <div className="grid grid-cols-3 divide-x divide-border/70 border-t border-border/70 bg-muted/30">
        {facts.map((fact) => (
          <div key={fact.label} className="px-2 py-3 text-center">
            {loading ? (
              <Skeleton className="mx-auto h-6 w-12" />
            ) : (
              <p className={cn('mb-0 flex items-center justify-center gap-1.5 text-lg font-extrabold tabular-nums', fact.tone)}>
                <span aria-hidden className={cn('h-1.5 w-1.5 shrink-0 rounded-full', fact.dot)} />
                {fact.value ?? 0}
              </p>
            )}
            <p className="mb-0 text-xs text-muted-foreground">{fact.label}</p>
          </div>
        ))}
      </div>
    </section>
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

      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-900 via-ink-800 to-ink-900 px-6 py-6 shadow-card ring-1 ring-inset ring-white/10 sm:px-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-brand-400/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-16 h-56 w-56 rounded-full bg-ink-500/30 blur-3xl" />
        <CarTaxiFront aria-hidden className="pointer-events-none absolute -bottom-5 right-6 hidden h-28 w-28 text-white/[0.07] sm:block" />
        <div className="relative">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300">Fleet overview</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {currentUser?.name ? `Welcome back, ${currentUser.name}` : 'Welcome back'}
          </h1>
          <p className="mb-0 mt-1 text-sm text-ink-300">{today} · here is the fleet right now.</p>
        </div>
      </section>

      {dashboard.isError ? (
        <Card className={cn(CARD_CHROME, 'border-destructive/30 bg-destructive/5')}>
          <CardContent className="py-10 text-center">
            <p className="text-sm font-semibold text-destructive">Could not load the dashboard</p>
            <button
              onClick={() => dashboard.refetch()}
              className={cn('mt-2 rounded text-sm font-medium text-primary underline-offset-4 hover:underline', FOCUS_RING)}
            >
              Try again
            </button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label="Bookings today" value={data?.bookings.today ?? 0} href="/admin/bookings/" icon={CalendarCheck} loading={loading} featured />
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

          <div className="grid gap-4">
            <BookingsTrendSection activity={data?.activity ?? []} bookings={data?.bookings} loading={loading} />


          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
            <FleetCard fleet={data?.fleet} pendingDrivers={data?.drivers.pending} loading={loading} />
            <PeopleCard customers={data?.customers} driversTotal={data?.drivers.total} loading={loading} />
            {/* <QualityCard reviews={data?.reviews} loading={loading} /> */}
          </div>


          <div className="hidden">
            <Card className={CARD_CHROME}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2.5 text-base">
                  <TitleIcon icon={ShieldCheck} /> Website &amp; inbox
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <Link
                  href="/admin/contact-messages/"
                  className={cn(
                    'group flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-all hover:border-primary/40 hover:bg-muted/40 hover:shadow-card',
                    FOCUS_RING
                  )}
                >
                  <span
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-inset ring-primary/15 transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                  >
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
                  <ChevronRight aria-hidden className="ml-auto h-4 w-4 shrink-0 text-muted-foreground/40 transition-transform motion-safe:group-hover:translate-x-0.5" />
                </Link>
                {CONTENT_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'group flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-all hover:border-primary/40 hover:bg-muted/40 hover:shadow-card',
                      FOCUS_RING
                    )}
                  >
                    <span
                      aria-hidden
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-inset ring-primary/15 transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                    >
                      <link.icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-foreground">{link.label}</span>
                      <span className="block text-xs text-muted-foreground">manage site {link.label.toLowerCase()}</span>
                    </span>
                    <ChevronRight aria-hidden className="ml-auto h-4 w-4 shrink-0 text-muted-foreground/40 transition-transform motion-safe:group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
