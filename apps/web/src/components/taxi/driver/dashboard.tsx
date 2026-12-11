'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import {
  BookingStatusEnum,
  DRIVER_STATUS_TRANSITIONS,
  PaymentStatusEnum,
  RIDE_STATUS_LABELS,
  type BookingDto,
  type BookingListItemDto,
  type BookingStatus,
} from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, CarTaxiFront, MapPin, Phone, Power, Radio, Star, Users } from 'lucide-react';
import { useState } from 'react';
import { bookingStatusTone, formatDateTime, formatMoney, timeAgo } from '../format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, Stat } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

/** What the button for each next status should say, in the driver's own words. */
const NEXT_STATUS_LABELS: Record<string, string> = {
  ARRIVED: "I'm at the pickup",
  ON_TRIP: 'Start the trip',
  COMPLETED: 'Finish the trip',
};

/* -------------------------------------------------------------- availability */

function AvailabilityToggle() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const availability = useQuery({
    queryKey: ['driver-availability'],
    queryFn: async () => (await unitOfService.DriverPortalService.getAvailability()).data.data,
  });

  const online = availability.data?.isOnline === true;
  // The driver's own switch is `isOnline`; `isAvailable` is the system's, and it drops on
  // its own while a ride is in hand. Showing both keeps "online but busy" from looking broken.
  const engaged = online && availability.data?.isAvailable === false;

  const toggle = useMutation({
    mutationFn: async () => unitOfService.DriverPortalService.setAvailability({ isOnline: !online }),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['driver-availability'] });
      void queryClient.invalidateQueries({ queryKey: ['driver-requests'] });
    },
    // The API refuses this for an unverified driver, and that refusal is the honest
    // answer to show: going online is a promise to customers, not a switch.
    onError: (err: unknown) => setError(apiMessage(err, 'We could not change your status.')),
  });

  return (
    <Card className={online ? 'border-success/30 bg-success/5' : ''}>
      <CardBody className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${online ? 'bg-success/15 text-success' : 'bg-ink-100 text-ink-400'}`}
            >
              <Radio className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-bold text-ink-900">{online ? "You're online" : "You're offline"}</p>
              <p className="text-sm text-ink-500">
                {engaged
                  ? 'On a ride - new requests resume when it ends.'
                  : online
                    ? 'New ride requests appear below automatically.'
                    : 'Go online to start receiving ride requests.'}
              </p>
            </div>
          </div>
          <Button
            variant={online ? 'secondary' : 'success'}
            loading={toggle.isPending || availability.isLoading}
            icon={<Power className="h-4 w-4" />}
            onClick={() => toggle.mutate()}
          >
            {online ? 'Go offline' : 'Go online'}
          </Button>
        </div>
        {error ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="alert">
            {error}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}

/* ------------------------------------------------------------- active ride */

function ActiveRide({ ride }: { ride: BookingDto }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const nextStatuses = (DRIVER_STATUS_TRANSITIONS[ride.status] ?? []) as BookingStatus[];

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['driver-active-ride'] });
    void queryClient.invalidateQueries({ queryKey: ['driver-rides'] });
    void queryClient.invalidateQueries({ queryKey: ['driver-requests'] });
  };

  const advance = useMutation({
    mutationFn: async (status: BookingStatus) => unitOfService.DriverPortalService.updateRideStatus(ride.id, { status }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (err: unknown) => setError(apiMessage(err, 'We could not update this ride.')),
  });

  const collect = useMutation({
    mutationFn: async () => unitOfService.DriverPortalService.collectCash(ride.id),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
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
            <Button key={status} loading={advance.isPending} onClick={() => advance.mutate(status)}>
              {NEXT_STATUS_LABELS[status] ?? RIDE_STATUS_LABELS[status] ?? status}
            </Button>
          ))}
          {awaitingCash ? (
            <Button variant="success" icon={<Banknote className="h-4 w-4" />} loading={collect.isPending} onClick={() => collect.mutate()}>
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
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['driver-requests'] });
    void queryClient.invalidateQueries({ queryKey: ['driver-active-ride'] });
  };

  const accept = useMutation({
    mutationFn: async () => unitOfService.DriverPortalService.acceptRequest(request.id),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    // Losing the race is normal, not a fault: another driver simply got there first.
    onError: (err: unknown) => setError(apiMessage(err, 'That ride has already been taken.')),
  });

  const reject = useMutation({
    mutationFn: async () => unitOfService.DriverPortalService.rejectRequest(request.id),
    onSuccess: invalidate,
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
        <Button fullWidth loading={accept.isPending} onClick={() => accept.mutate()}>
          Accept
        </Button>
        <Button variant="ghost" loading={reject.isPending} onClick={() => reject.mutate()}>
          Pass
        </Button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ screen */

export function DriverDashboardScreen() {
  const profile = useQuery({
    queryKey: ['driver-profile'],
    queryFn: async () => (await unitOfService.DriverPortalService.getProfile()).data.data,
  });

  // Same key as the Ride history screen, so the cache is shared rather than fetched twice.
  const rides = useQuery({
    queryKey: ['driver-rides'],
    queryFn: async () => (await unitOfService.DriverPortalService.getRides({ page: 1, recordPerPage: 100 })).data.data,
  });

  // Shares ['driver-availability'] with the banner; one fetch serves both.
  const availability = useQuery({
    queryKey: ['driver-availability'],
    queryFn: async () => (await unitOfService.DriverPortalService.getAvailability()).data.data,
  });
  const online = availability.data?.isOnline === true;

  const activeRide = useQuery({
    queryKey: ['driver-active-ride'],
    queryFn: async () => (await unitOfService.DriverPortalService.getActiveRide()).data.data ?? null,
    refetchInterval: 20_000,
  });

  const requests = useQuery({
    queryKey: ['driver-requests'],
    queryFn: async () => (await unitOfService.DriverPortalService.getRequests()).data.data ?? [],
    // Only polled when the driver is free: a driver mid-trip has no use for the feed.
    enabled: !activeRide.data,
    refetchInterval: 15_000,
  });

  if (profile.isLoading) return <LoadingState label="Loading your dashboard" />;
  if (profile.isError) return <ErrorState onRetry={() => void profile.refetch()} />;

  const driver = profile.data;
  const firstName = (driver?.name ?? '').trim().split(/\s+/)[0] || 'driver';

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
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[28px]">Good to see you, {firstName}</h1>
        <p className="mt-1 text-sm text-ink-500">Here&apos;s what&apos;s happening on the road today.</p>
      </div>

      <div className="mb-6">
        <AvailabilityToggle />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Rides today" value={todays.length} icon={<CarTaxiFront className="h-4 w-4" />} />
        <Stat label="Earned today" value={formatMoney(earnedToday)} icon={<Banknote className="h-4 w-4" />} />
        <Stat
          label="Your rating"
          value={driver?.rating != null ? driver.rating.toFixed(1) : 'New'}
          hint={driver?.ratingCount ? `${driver.ratingCount} rating${driver.ratingCount === 1 ? '' : 's'}` : '0 ratings'}
          icon={<Star className="h-4 w-4" />}
        />
        <Stat
          label="Total earnings"
          value={formatMoney(driver?.collectedEarnings ?? 0)}
          hint={`${driver?.totalTrips ?? 0} completed ride${(driver?.totalTrips ?? 0) === 1 ? '' : 's'}`}
          icon={<MapPin className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <div className="space-y-6">
          {activeRide.isLoading ? (
            <Card>
              <LoadingState label="Checking your current ride" />
            </Card>
          ) : activeRide.data ? (
            <ActiveRide ride={activeRide.data} />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-ink-900">Ride requests</h2>
                {online && (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-success">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                    </span>
                    Live
                  </span>
                )}
              </div>
              {requests.isLoading ? (
                <Card>
                  <LoadingState label="Looking for requests" />
                </Card>
              ) : requests.isError ? (
                <Card>
                  <ErrorState onRetry={() => void requests.refetch()} />
                </Card>
              ) : (requests.data?.length ?? 0) === 0 ? (
                <Card>
                  <EmptyState
                    title={online ? 'Waiting for ride requests' : 'No requests right now'}
                    body={
                      online
                        ? 'New requests near you appear here automatically. Keep this page open.'
                        : 'Go online and keep this page open. New requests appear here as riders book, and the first driver to accept gets the trip.'
                    }
                  />
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {(requests.data ?? []).map((request) => (
                    <RequestCard key={request.id} request={request} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="How requests work" />
            <CardBody className="space-y-3 text-sm text-ink-600">
              <p>Only requests matching your active cab&apos;s class are shown. Change your active cab from My vehicles.</p>
              <p>The first driver to accept gets the ride; if you see &quot;already taken&quot;, someone beat you to it.</p>
              <p>A request nobody accepts within 15 minutes is cancelled automatically.</p>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
