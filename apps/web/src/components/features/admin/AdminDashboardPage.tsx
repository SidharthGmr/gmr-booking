import { BOOKING_STATUS_LABELS, BookingStatus } from '@taxi/shared';
import { Activity, BadgeCheck, CarTaxiFront, ClipboardList, IndianRupee, Star, Users } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { BarList, ColumnChart } from '@/components/common/MiniCharts';
import { RatingDistribution } from '@/components/common/ReviewList';
import { BookingStatusBadge } from '@/components/common/StatusBadge';
import { Avatar, Card, CardBody, CardHeader, ErrorState, PageHeader, PageLoader, StatCard } from '@/components/ui';
import { useDashboardStats } from '@/hooks/service-hooks/useDashboardService';
import { cn, formatMoney, shortAddress, timeAgo } from '@/lib/utils';

const RANGES = [7, 14, 30];

export function AdminDashboardPage() {
  const [days, setDays] = useState(7);
  const { data, isLoading, error, refetch } = useDashboardStats({ days });

  if (isLoading) return <PageLoader />;
  if (error || !data) return <ErrorState message={error?.message ?? 'No data'} onRetry={refetch} />;

  const { totals, trend, bookingsByStatus, topDrivers, recentBookings, ratingDistribution } = data;
  const periodRevenue = trend.reduce((s, t) => s + t.revenue, 0);
  const periodBookings = trend.reduce((s, t) => s + t.bookings, 0);
  const dayLabel = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  return (
    <>
      <PageHeader
        title="Overview"
        description="Live snapshot of riders, drivers and bookings across the platform."
        actions={
          <div className="flex rounded-xl bg-white p-1 ring-1 ring-ink-200" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setDays(r)}
                className={cn('rounded-lg px-3 py-1.5 text-xs font-semibold', days === r ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-50')}
              >
                {r} days
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue collected" value={formatMoney(totals.revenue)} hint={`${totals.pendingPayments} payments pending`} icon={<IndianRupee className="h-5 w-5" />} tone="brand" />
        <StatCard label="Total bookings" value={totals.bookings} hint={`${totals.activeBookings} in progress now`} icon={<ClipboardList className="h-5 w-5" />} tone="blue" />
        <StatCard label="Drivers" value={totals.drivers} hint={`${totals.onlineDrivers} online · ${totals.pendingDrivers} awaiting verification`} icon={<CarTaxiFront className="h-5 w-5" />} tone="violet" />
        <StatCard label="Customers" value={totals.customers} hint={`Avg rating ${totals.averageRating ? totals.averageRating.toFixed(2) : '—'}★`} icon={<Users className="h-5 w-5" />} tone="green" />
      </div>

      {totals.pendingDrivers > 0 && (
        <Link
          href="/admin/drivers"
          className="mt-4 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900 hover:bg-amber-100"
        >
          <BadgeCheck className="h-5 w-5" />
          <span>
            <strong>{totals.pendingDrivers}</strong> driver{totals.pendingDrivers > 1 ? 's are' : ' is'} waiting for verification.
          </span>
          <span className="ml-auto font-semibold">Review →</span>
        </Link>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Bookings per day"
            description={`${periodBookings} bookings · ${formatMoney(periodRevenue)} completed fares in the last ${days} days`}
          />
          <CardBody>
            <ColumnChart
              caption="Bookings per day"
              data={trend.map((t) => ({
                key: t.date,
                label: dayLabel(t.date),
                value: t.bookings,
                tooltip: (
                  <>
                    <strong>{dayLabel(t.date)}</strong> · {t.bookings} bookings · {t.completed} completed · {formatMoney(t.revenue)}
                  </>
                ),
              }))}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Bookings by status" description="All time" />
          <CardBody>
            <BarList
              data={Object.values(BookingStatus).map((s) => ({ label: BOOKING_STATUS_LABELS[s], value: bookingsByStatus[s] ?? 0 }))}
            />
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent bookings"
            action={
              <Link href="/admin/bookings" className="text-sm font-semibold text-ink-600 hover:text-ink-900">
                View all
              </Link>
            }
          />
          {recentBookings.length ? (
            <ul className="divide-y divide-ink-100">
              {recentBookings.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-ink-50/70">
                    <Activity className="h-4 w-4 shrink-0 text-ink-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {shortAddress(b.pickupLocation.address)} → {shortAddress(b.dropoffLocation.address)}
                      </p>
                      <p className="text-xs text-ink-500">
                        {b.customer.name} · {timeAgo(b.requestedAt)}
                      </p>
                    </div>
                    <span className="hidden text-sm font-semibold text-ink-900 sm:block">{formatMoney(b.finalFare ?? b.estimatedFare)}</span>
                    <BookingStatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <CardBody className="text-sm text-ink-500">No bookings yet.</CardBody>
          )}
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Top drivers" description="By completed rides" />
            <CardBody className="space-y-3">
              {topDrivers.length ? (
                topDrivers.map((d, i) => (
                  <div key={d.driverId} className="flex items-center gap-3">
                    <span className="w-4 text-sm font-bold text-ink-400">{i + 1}</span>
                    <Avatar name={d.name} size="sm" />
                    <span className="flex-1 truncate text-sm font-medium text-ink-900">{d.name}</span>
                    <span className="text-xs text-ink-500">{d.totalRides} rides</span>
                    <span className="flex items-center gap-0.5 text-xs font-semibold text-ink-700">
                      <Star className="h-3 w-3 fill-brand-400 text-brand-400" />
                      {d.averageRating ? d.averageRating.toFixed(1) : '—'}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-ink-500">No completed rides yet.</p>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Ratings" description="All reviews" />
            <CardBody>
              <RatingDistribution distribution={ratingDistribution} />
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
