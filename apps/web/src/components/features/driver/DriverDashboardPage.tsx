import type { IBooking, IDriver } from '@taxi/shared';
import { Banknote, Car, CheckCircle2, Clock, ExternalLink, Power, Radio, Star, Wallet } from 'lucide-react';
import Link from 'next/link';
import { DriverRideActions } from '@/components/booking/DriverRideActions';
import { CustomerCard } from '@/components/booking/PersonCard';
import { RouteMap } from '@/components/booking/RouteMap';
import { RouteSummary } from '@/components/booking/RouteSummary';
import { BookingStatusBadge } from '@/components/common/StatusBadge';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageLoader,
  Skeleton,
  StatCard,
} from '@/components/ui';
import { emptyStates } from '@/content/copy';
import { useAuth } from '@/hooks/useAuth';
import { useAcceptBooking, useActiveBooking, useRejectBooking, useRideRequests } from '@/hooks/service-hooks/useBookingService';
import { useDriverStats, useMyDriverProfile, useUpdateAvailability } from '@/hooks/service-hooks/useDriverService';
import { cn, formatDistance, formatDuration, formatMoney, timeAgo } from '@/lib/utils';

function AvailabilityToggle({ driver }: { driver: IDriver }) {
  const update = useUpdateAvailability();
  const status = driver.availability?.status ?? 'OFFLINE';
  const online = status !== 'OFFLINE';
  const onTrip = status === 'ON_TRIP';

  return (
    <Card className={cn('overflow-hidden', online ? 'border-emerald-200' : '')}>
      <div className={cn('flex flex-col gap-4 p-5 sm:flex-row sm:items-center', online ? 'bg-emerald-50/60' : 'bg-white')}>
        <div
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
            online ? 'bg-emerald-500 text-white' : 'bg-ink-100 text-ink-500',
          )}
        >
          <Radio className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <p className="text-lg font-bold text-ink-900">
            {onTrip ? 'You’re on a trip' : online ? 'You’re online' : 'You’re offline'}
          </p>
          <p className="text-sm text-ink-500">
            {onTrip
              ? 'Finish the current ride to receive new requests.'
              : online
                ? 'New ride requests appear below automatically.'
                : 'Go online to start receiving ride requests.'}
          </p>
        </div>
        <Button
          size="lg"
          variant={online ? 'secondary' : 'success'}
          icon={<Power className="h-5 w-5" />}
          loading={update.isPending}
          disabled={onTrip}
          onClick={() => update.mutate({ status: online ? 'OFFLINE' : 'ONLINE' })}
        >
          {online ? 'Go offline' : 'Go online'}
        </Button>
      </div>
    </Card>
  );
}

function RideRequestCard({ booking }: { booking: IBooking }) {
  const accept = useAcceptBooking();
  const reject = useRejectBooking();
  return (
    <div className="animate-fade-in rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-2xl font-extrabold text-ink-900">{formatMoney(booking.estimatedFare)}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-ink-500">
            <span>{formatDistance(booking.distanceKm)}</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> ~{formatDuration(booking.estimatedDurationMin)}
            </span>
          </p>
        </div>
        <span className="text-xs font-medium text-ink-400">{timeAgo(booking.requestedAt)}</span>
      </div>
      <div className="mt-4">
        <RouteSummary pickup={booking.pickupLocation} dropoff={booking.dropoffLocation} />
      </div>
      <div className="mt-5 grid grid-cols-[1fr_2fr] gap-2">
        <Button variant="secondary" loading={reject.isPending} onClick={() => reject.mutate(booking.id)}>
          Decline
        </Button>
        <Button
          variant="dark"
          icon={<CheckCircle2 className="h-4 w-4" />}
          loading={accept.isPending}
          onClick={() => accept.mutate(booking.id)}
        >
          Accept ride
        </Button>
      </div>
    </div>
  );
}

function CurrentRide({ booking }: { booking: IBooking }) {
  return (
    <Card>
      <CardHeader
        title="Current ride"
        description={<span className="font-mono text-xs">{booking.bookingNumber}</span>}
        action={<BookingStatusBadge status={booking.status} />}
      />
      <div className="grid gap-0 lg:grid-cols-2">
        <CardBody className="space-y-5">
          <CustomerCard customer={booking.customer} />
          <RouteSummary pickup={booking.pickupLocation} dropoff={booking.dropoffLocation} />
          <div className="flex items-center justify-between rounded-xl bg-ink-50 px-4 py-3">
            <span className="text-sm text-ink-600">Collect in cash</span>
            <span className="text-lg font-bold text-ink-900">{formatMoney(booking.estimatedFare)}</span>
          </div>
          <DriverRideActions booking={booking} />
          <Link href={`/driver/rides/${booking.id}`} className="block">
            <Button variant="ghost" fullWidth icon={<ExternalLink className="h-4 w-4" />}>
              Full ride details
            </Button>
          </Link>
        </CardBody>
        <div className="p-5 pt-0 lg:pl-0 lg:pt-5">
          <RouteMap pickup={booking.pickupLocation} dropoff={booking.dropoffLocation} className="h-72 lg:h-full" />
        </div>
      </div>
    </Card>
  );
}

export function DriverDashboardPage() {
  const { user } = useAuth();
  const { data: driver, isLoading } = useMyDriverProfile();
  const { data: stats } = useDriverStats();
  const { data: activeRide } = useActiveBooking();

  const isVerified = driver?.verificationStatus === 'VERIFIED';
  const isOnline = driver?.availability?.status === 'ONLINE';
  const requests = useRideRequests(isVerified && isOnline && !activeRide);

  if (isLoading || !driver) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[28px]">
          Good to see you, {user?.name.split(' ')[0]}
        </h1>
        <p className="mt-1 text-sm text-ink-500">Here’s what’s happening on the road today.</p>
      </div>

      {driver.verificationStatus === 'PENDING' && (
        <Alert tone="warning" title="Your account is awaiting verification">
          Our team is reviewing your licence. Meanwhile, add your vehicle so you’re ready to go.
        </Alert>
      )}
      {driver.verificationStatus === 'REJECTED' && (
        <Alert tone="danger" title="Verification was not approved">
          {driver.verificationNote ?? 'Update your licence details in your profile to be reviewed again.'}{' '}
          <Link href="/driver/profile" className="font-semibold underline">
            Update profile
          </Link>
        </Alert>
      )}
      {!driver.activeVehicle && (
        <Alert tone="info" title="Add a vehicle to start driving">
          You need an active vehicle before going online.{' '}
          <Link href="/driver/vehicles" className="font-semibold underline">
            Add vehicle
          </Link>
        </Alert>
      )}
      {(stats?.pendingCashCollection ?? 0) > 0 && !activeRide && (
        <Alert tone="success" title={`${formatMoney(stats?.pendingCashCollection)} in cash to confirm`}>
          Mark collected fares as paid to keep your earnings accurate.{' '}
          <Link href="/driver/earnings" className="font-semibold underline">
            Review payments
          </Link>
        </Alert>
      )}

      {isVerified && driver.activeVehicle && <AvailabilityToggle driver={driver} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Rides today" value={stats?.ridesToday ?? '—'} icon={<Car className="h-5 w-5" />} tone="blue" />
        <StatCard label="Earned today" value={formatMoney(stats?.earningsToday)} icon={<Wallet className="h-5 w-5" />} tone="brand" />
        <StatCard
          label="Your rating"
          value={stats?.totalRatings ? stats.averageRating.toFixed(2) : 'New'}
          hint={`${stats?.totalRatings ?? 0} ratings`}
          icon={<Star className="h-5 w-5" />}
          tone="violet"
        />
        <StatCard label="Total earnings" value={formatMoney(stats?.totalEarnings)} hint={`${stats?.totalRides ?? 0} completed rides`} icon={<Banknote className="h-5 w-5" />} tone="green" />
      </div>

      {activeRide ? (
        <CurrentRide booking={activeRide} />
      ) : isVerified && driver.activeVehicle ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink-900">Ride requests</h2>
            {isOnline && (
              <span className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live
              </span>
            )}
          </div>
          {!isOnline ? (
            <Card>
              <EmptyState icon={<Power className="h-6 w-6" />} title={emptyStates.offline.title} description={emptyStates.offline.body} />
            </Card>
          ) : requests.isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-56 rounded-2xl" />
              <Skeleton className="h-56 rounded-2xl" />
            </div>
          ) : requests.data?.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {requests.data.map((b) => (
                <RideRequestCard key={b.id} booking={b} />
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState icon={<Radio className="h-6 w-6" />} title={emptyStates.requests.title} description={emptyStates.requests.body} />
            </Card>
          )}
        </section>
      ) : null}
    </div>
  );
}
