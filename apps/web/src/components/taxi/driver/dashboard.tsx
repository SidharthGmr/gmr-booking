'use client';

import {
  useAcceptRequest,
  useAdvanceRide,
  useCollectCash,
  useDriverActiveRide,
  useDriverAvailability,
  useDriverProfile,
  useDriverRequests,
  useDriverRides,
  useRejectRequest,
} from '@/hooks/service-hooks/useDriverPortalService';
import {
  BookingStatusEnum,
  DRIVER_STATUS_TRANSITIONS,
  PaymentStatusEnum,
  RIDE_STATUS_LABELS,
  type BookingDto,
  type BookingListItemDto,
  type BookingStatus,
} from '@cms/types';
import { Banknote, CarTaxiFront, MapPin, Phone, Star, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { RideRow } from '../ride-row';
import { bookingStatusTone, formatDateTime, formatMoney, formatTime, timeAgo } from '../format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, Stat } from '../ui';
import { startIncomingAlarm, stopIncomingAlarm } from '@/lib/ride-alert';
import { AvailabilityToggle } from './availabilityToggle';

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

const REQUEST_RULES: { title: string; body: string }[] = [
  {
    title: 'You see every open request',
    body: 'The feed is not filtered by cab class, so some of these may not be yours to take. Check the class on the card before you tap accept.',
  },
  {
    title: 'Your cab class is checked when you accept',
    body: 'If the rider booked a class your active cab is not, the accept is refused and the ride stays open for someone else. Change your active cab from My vehicles.',
  },
  {
    title: 'First to accept gets the ride',
    body: 'Two drivers can tap at the same moment; only one wins. The other is told another driver has already taken it, and the card clears.',
  },
  {
    title: 'Unclaimed website requests expire after 15 minutes',
    body: 'Measured from the pickup time, so a ride booked ahead for later today stays open until then. Bookings taken over the phone never expire - a dispatcher assigns those by hand.',
  },
];

/** What the button for each next status should say, in the driver's own words. */
const NEXT_STATUS_LABELS: Record<string, string> = {
  ARRIVED: "I'm at the pickup",
  ON_TRIP: 'Start the trip',
  COMPLETED: 'Finish the trip',
};

/* -------------------------------------------------------------- availability */

/* ------------------------------------------------------------- active ride */

function ActiveRide({ ride }: { ride: BookingDto }) {
  const [error, setError] = useState<string | null>(null);

  const nextStatuses = (DRIVER_STATUS_TRANSITIONS[ride.status] ?? []) as BookingStatus[];

  //   const handleDelete = async (id: number) => {
  //   const response = await deleteMutation.mutateAsync(id);
  //   if (response && response.status === 200) {
  //     toast({ variant: 'success', title: 'Category deleted' });
  //   } else {
  //     const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
  //     toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
  //   }
  //   closeDeleteModal(true);
  // };

  const advance = useAdvanceRide();
  const advanceTo = (status: BookingStatus) =>
    advance.mutate(
      { rideId: ride.id, status },
      {
        onSuccess: () => setError(null),
        onError: (err: unknown) => setError(apiMessage(err, 'We could not update this ride.')),
      }
    );

  const collect = useCollectCash();
  const collectCash = () =>
    collect.mutate(ride.id, {
      onSuccess: () => setError(null),
      onError: (err: unknown) => setError(apiMessage(err, 'We could not record that payment.')),
    });

  const awaitingCash = ride.status === BookingStatusEnum.Completed && ride.paymentStatus !== PaymentStatusEnum.Paid;

  return (
    <Card>
      <CardHeader
        title={RIDE_STATUS_LABELS[ride.status] ?? ride.status}
        description={<span className="font-mono text-xs">{ride.bookingNumber}</span>}
        action={<Badge tone={bookingStatusTone(ride.status)}>{RIDE_STATUS_LABELS[ride.status]}</Badge>}
      />
      <CardBody className="space-y-4">
        <div className="flex items-center gap-4 rounded-xl border border-ink-100 bg-ink-50 p-4">
          <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-400 text-ink-900">
            <Users className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink-900">{ride.customerName}</p>
            <p className="truncate text-sm text-ink-500">{formatDateTime(ride.pickupAt)}</p>
          </div>
          {ride.customerPhone ? (
            <a
              href={`tel:${ride.customerPhone}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-white hover:bg-ink-800"
              aria-label={`Call ${ride.customerName}`}
            >
              <Phone className="h-4 w-4" />
            </a>
          ) : null}
        </div>

        <div className="space-y-3 rounded-xl border border-ink-100 p-4">
          <p className="flex gap-3 text-sm">
            <span
              aria-hidden
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-900 text-[10px] font-bold text-white"
            >
              A
            </span>
            <span className="text-ink-700">{ride.pickupAddress}</span>
          </p>
          <p className="flex gap-3 text-sm">
            <span
              aria-hidden
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-400 text-[10px] font-bold text-ink-900"
            >
              B
            </span>
            <span className="text-ink-700">{ride.dropAddress ?? 'Destination not set'}</span>
          </p>
          {ride.specialInstructions ? <p className="border-t border-ink-100 pt-3 text-sm text-ink-600">{ride.specialInstructions}</p> : null}
        </div>

        <div className="flex items-center justify-between rounded-xl bg-ink-900 px-4 py-3 text-white">
          <span className="text-sm text-ink-300">Fare to collect, in cash</span>
          <span className="text-lg font-extrabold text-brand-400">{formatMoney(ride.totalFare)}</span>
        </div>

        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {nextStatuses.map((status) => (
            <Button key={status} loading={advance.isPending} onClick={() => advanceTo(status)}>
              {NEXT_STATUS_LABELS[status] ?? RIDE_STATUS_LABELS[status] ?? status}
            </Button>
          ))}
          {awaitingCash ? (
            <Button variant="success" icon={<Banknote className="h-4 w-4" />} loading={collect.isPending} onClick={collectCash}>
              Cash received
            </Button>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}

/* ----------------------------------------------------------------- requests */

function RequestCard({ request }: { request: BookingListItemDto }) {
  const [error, setError] = useState<string | null>(null);

  const accept = useAcceptRequest();
  const acceptRide = () =>
    accept.mutate(request.id, {
      onSuccess: () => setError(null),
      // Losing the race is normal, not a fault: another driver simply got there first.
      onError: (err: unknown) => setError(apiMessage(err, 'That ride has already been taken.')),
    });

  const reject = useRejectRequest();
  const rejectRide = () =>
    reject.mutate(request.id, {
      onError: (err: unknown) => setError(apiMessage(err, 'We could not pass on that ride.')),
    });

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs text-ink-500">{request.bookingNumber}</p>
          <p className="mt-1 truncate text-sm font-semibold text-ink-900">{request.pickupAddress}</p>
          <p className="truncate text-sm text-ink-500">to {request.dropAddress ?? 'destination not set'}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-extrabold text-ink-900">{formatMoney(request.totalFare)}</p>
          <p className="text-[11px] text-ink-500">cash</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-500">
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" />
          {request.passengerCount}
        </span>
        {request.vehicleType ? (
          <span className="flex items-center gap-1">
            <CarTaxiFront className="h-3.5 w-3.5" />
            {request.vehicleType.name}
          </span>
        ) : null}
        <span>Requested {timeAgo(request.createdAt)}</span>
      </div>

      {error ? (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex gap-2">
        <Button fullWidth loading={accept.isPending} onClick={acceptRide}>
          Accept
        </Button>
        <Button variant="ghost" loading={reject.isPending} onClick={rejectRide}>
          Pass
        </Button>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------- rides today */

/**
 * "Rides today", recreated as a day-at-a-glance rather than a bare count.
 *
 * The number alone never answered the question a driver actually has mid-shift - "how is
 * my day going?" - so the card shows the shape of the day: how much of it is already done
 * (green), what is in hand right now (orange), what is still to come (grey), and the one
 * thing worth planning around, the next pickup time. Cancelled rides were filtered out
 * upstream; a no-show stays, said plainly rather than painted as progress.
 */
function RidesTodayCard({ rides }: { rides: BookingListItemDto[] }) {
  const MOVING: BookingStatus[] = [BookingStatusEnum.Assigned, BookingStatusEnum.Arrived, BookingStatusEnum.OnTrip];

  const done = rides.filter((ride) => ride.status === BookingStatusEnum.Completed).length;
  const moving = rides.filter((ride) => MOVING.includes(ride.status)).length;
  const missed = rides.filter((ride) => ride.status === BookingStatusEnum.NoShow).length;
  const ahead = rides.length - done - moving - missed;

  const nextPickup = rides
    .filter((ride) => !MOVING.includes(ride.status) && ride.status !== BookingStatusEnum.Completed && ride.status !== BookingStatusEnum.NoShow)
    .map((ride) => new Date(ride.pickupAt))
    .filter((at) => at.getTime() >= Date.now())
    .sort((a, b) => a.getTime() - b.getTime())[0];

  const segments = [
    { count: done, className: 'bg-success' },
    { count: moving, className: 'bg-brand-400' },
    { count: missed, className: 'bg-destructive/60' },
    { count: ahead, className: 'bg-ink-200' },
  ].filter((segment) => segment.count > 0);

  const parts = [
    done > 0 && `${done} done`,
    moving > 0 && `${moving} on the road`,
    ahead > 0 && `${ahead} to come`,
    missed > 0 && `${missed} no-show`,
  ].filter(Boolean);

  return (
    <Stat
      label="Rides today"
      tone="brand"
      icon={<CarTaxiFront />}
      value={rides.length}
      valueAside={nextPickup ? `next pickup ${formatTime(nextPickup)}` : undefined}
      hint={parts.length > 0 ? parts.join(' - ') : 'No rides yet - stay online.'}
    >
      {/* The day as a bar: each ride is one equal slice, coloured by where it stands. */}
      <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full" role="presentation">
        {segments.length === 0 ? (
          <span className="flex-1 rounded-full bg-ink-100" />
        ) : (
          segments.map((segment, index) => <span key={index} className={cn('rounded-full', segment.className)} style={{ flexGrow: segment.count }} />)
        )}
      </div>
    </Stat>
  );
}

/* ------------------------------------------------------------- recent rides */

/**
 * The last five trips, newest first - a glance, not a history.
 *
 * Sorted here rather than trusted from the server because this reuses the dashboard's
 * wide rides fetch, whose order is the endpoint's default; five rows and a "View all"
 * link is the whole job, so anything deeper belongs to /driver/rides and its filters.
 */
function RecentRides({ rides }: { rides: BookingListItemDto[] }) {
  const recent = [...rides].sort((a, b) => new Date(b.pickupAt).getTime() - new Date(a.pickupAt).getTime()).slice(0, 5);

  return (
    <Card>
      <CardHeader
        title="Recent rides"
        description="Your last five trips."
        action={
          <Link href="/driver/rides" className="text-sm font-semibold text-brand-700 hover:underline">
            View all
          </Link>
        }
      />
      {recent.length === 0 ? (
        <EmptyState title="No rides yet" body="Trips you accept appear here once they are done." />
      ) : (
        <CardBody className="p-0">
          {recent.map((ride) => (
            <RideRow
              key={ride.id}
              ride={ride}
              meta={[ride.customerName, RIDE_STATUS_LABELS[ride.status] ?? ride.status]}
              fareNote={ride.paymentStatus === PaymentStatusEnum.Paid ? 'collected' : 'due'}
            />
          ))}
        </CardBody>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ screen */

export function DriverDashboardScreen() {
  const profile = useDriverProfile();

  // Same params as the earnings screen, so the two share one cache entry.
  const rides = useDriverRides({ page: 1, recordPerPage: 100 });

  // Shares the availability cache with the banner; one fetch serves both.
  const availability = useDriverAvailability();
  const online = availability.data?.isOnline === true;

  const activeRide = useDriverActiveRide();

  const requests = useDriverRequests(!activeRide.data);

  /*
   * The alarm follows what is actually on screen.
   *
   * The socket event starts it, but only this decides when it stops - and it stops for every
   * reason at once: the driver accepted (the request leaves the list and an active ride
   * appears), they declined (it leaves the list), they went offline, the request expired, or
   * they navigated away. Driving it from the event instead would mean a ring with no matching
   * "it ended" message could keep going forever.
   */
  const pendingRequests = requests.data?.length ?? 0;
  const shouldAlarm = online && !activeRide.data && pendingRequests > 0;

  useEffect(() => {
    if (shouldAlarm) startIncomingAlarm();
    else stopIncomingAlarm();
  }, [shouldAlarm]);

  // Leaving the dashboard silences it too; the ride feed is not visible to act on from elsewhere.
  useEffect(() => () => stopIncomingAlarm(), []);

  if (profile.isLoading) return <LoadingState label="Loading your dashboard" />;
  if (profile.isError) return <ErrorState onRetry={() => void profile.refetch()} />;

  // The counters are computed per request (live rating, completed trips, cash
  // collected) and are what the stat row reads; the greeting takes its name from
  // the session instead of this profile, so nothing here waits on the fetch.
  const stats = profile.data ?? null;

  /*
   * Today's numbers are derived from the same ride list the history and earnings screens
   * read - one source of truth - and only cash actually collected counts as earned.
   */
  const rideList = rides.data?.data ?? [];
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todays = rideList.filter(
    (ride) => new Date(ride.pickupAt).getTime() >= startOfToday.getTime() && ride.status !== BookingStatusEnum.Cancelled
  );
  const earnedToday = todays
    .filter((ride) => ride.status === BookingStatusEnum.Completed && ride.paymentStatus === PaymentStatusEnum.Paid)
    .reduce((sum, ride) => sum + ride.totalFare, 0);

  return (
    <>
      <div className="grid gap-6">
        <div className="grid grid-cols-8 gap-5">
          <div className="col-span-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <RidesTodayCard rides={todays} />
              <Stat label="Earned today" tone="green" value={formatMoney(earnedToday)} hint="Cash collected since midnight" icon={<Banknote />} />
              <Stat
                label="Your rating"
                tone="amber"
                value={stats?.averageRating != null ? stats.averageRating.toFixed(1) : 'New'}
                hint={stats?.reviewCount ? `${stats.reviewCount} rating${stats.reviewCount === 1 ? '' : 's'}` : '0 ratings'}
                icon={<Star />}
              />
              <Stat
                label="Total earnings"
                tone="violet"
                value={formatMoney(stats?.collectedEarnings ?? 0)}
                hint={`${stats?.completedTrips ?? 0} completed ride${(stats?.completedTrips ?? 0) === 1 ? '' : 's'}`}
                icon={<MapPin />}
              />
            </div>
          </div>
          <div className="col-span-2">
            <AvailabilityToggle />
          </div>
        </div>

        <div className="grid grid-cols-9 gap-5">
          <div className="col-span-5 space-y-6">
            {activeRide.isLoading ? (
              <Card>
                <LoadingState label="Checking your current ride" />
              </Card>
            ) : activeRide.data ? (
              <ActiveRide ride={activeRide.data} />
            ) : (
              <div className="space-y-4">
                <Card>
                  <CardHeader title="Ride requests" description={online && (
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-success">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                      </span>
                      Live
                    </span>
                  )} />
                  <CardBody className="">


                    {requests.isLoading ? (
                      <Card>
                        <LoadingState label="Looking for requests" />
                      </Card>
                    ) : requests.isError ? (
                      <Card>
                        <ErrorState onRetry={() => void requests.refetch()} />
                      </Card>
                    ) : (requests.data?.length ?? 0) === 0 ? (

                      <EmptyState
                        title={online ? 'Waiting for ride requests' : 'No requests right now'}
                        body={
                          online
                            ? 'New requests near you appear here automatically. Keep this page open.'
                            : 'Go online and keep this page open. New requests appear here as riders book, and the first driver to accept gets the trip.'
                        }
                      />

                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {(requests.data ?? []).map((request) => (
                          <RequestCard key={request.id} request={request} />
                        ))}
                      </div>
                    )}
                  </CardBody>
                </Card>


              </div>
            )}
          </div>
          <div className="col-span-4 space-y-6">
            <RecentRides rides={rideList} />
            <Card>
              <CardHeader title="How requests work" description="Four things worth knowing before you tap accept." />
              <CardBody className="p-0">
                <ol className="divide-y divide-ink-100">
                  {REQUEST_RULES.map((rule, index) => (
                    <li key={rule.title} className="flex gap-3 px-5 py-4">
                      <span
                        aria-hidden
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-100 text-xs font-bold text-ink-600"
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-ink-900">{rule.title}</p>
                        <p className="text-sm leading-relaxed text-ink-600">{rule.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>
          </div>
          <div className="col-span-4 space-y-6"></div>
        </div>
      </div>
    </>
  );
}
