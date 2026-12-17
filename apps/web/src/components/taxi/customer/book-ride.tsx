'use client';

import { useActiveRide, useCancelRide } from '@/hooks/service-hooks/useRideService';
import { BookingStatusEnum, CUSTOMER_CANCELLABLE_STATUSES, RIDE_STATUS_LABELS, type BookingDto } from '@cms/types';
import { CarTaxiFront, Phone } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { bookingStatusTone, formatKm, formatMoney, timeAgo } from '../format';
import { Badge, Button, Card, CardBody, CardHeader, LoadingState } from '../ui';
import { BookingForm } from './bookingForm';

/** How long the API holds an unclaimed request open. Mirrors REQUEST_TTL_MINUTES server-side. */
const REQUEST_TTL_MINUTES = 15;

 



/* ------------------------------------------------------------- active ride */

function SearchingForDriver({ booking }: { booking: BookingDto }) {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <div className="relative flex h-24 w-24 items-center justify-center">
        <span aria-hidden className="absolute h-full w-full animate-ping rounded-full bg-brand-300/50" />
        <span aria-hidden className="relative flex h-14 w-14 items-center justify-center rounded-full bg-brand-400">
          <CarTaxiFront className="h-7 w-7 text-ink-900" />
        </span>
      </div>
      <p className="mt-5 text-lg font-bold text-ink-900">Finding a driver near you</p>
      <p className="mt-1 max-w-xs text-sm text-ink-500">
        Requested {timeAgo(booking.createdAt)}. Drivers nearby can see your request and the first to accept it is yours. If nobody accepts within{' '}
        {REQUEST_TTL_MINUTES} minutes we will cancel it so you can try again.
      </p>
    </div>
  );
}

function DriverCard({ booking }: { booking: BookingDto }) {
  const driver = booking.driver;
  if (!driver) return null;

  return (
    <div className="flex items-center gap-4 rounded-xl border border-ink-100 bg-ink-50 p-4">
      <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-400 text-ink-900">
        <CarTaxiFront className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink-900">{driver.name}</p>
        <p className="truncate text-sm text-ink-500">
          {booking.vehicle
            ? `${booking.vehicle.registrationNumber}${booking.vehicle.make ? ` - ${booking.vehicle.make}` : ''}`
            : 'Cab details to follow'}
        </p>
      </div>
      {driver.phone ? (
        <a
          href={`tel:${driver.phone}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-white hover:bg-ink-800"
          aria-label={`Call ${driver.name}`}
        >
          <Phone className="h-4 w-4" />
        </a>
      ) : null}
    </div>
  );
}

function ActiveRide({ booking }: { booking: BookingDto }) {
  const [cancelError, setCancelError] = useState<string | null>(null);
  const canCancel = CUSTOMER_CANCELLABLE_STATUSES.includes(booking.status);

  const cancel = useCancelRide();
  const cancelRide = () =>
    cancel.mutate(
      { bookingId: booking.id, model: { cancellationReason: 'Cancelled by the rider' } },
      {
        onError: (error: unknown) => {
          const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
          setCancelError(message ?? 'We could not cancel that ride.');
        },
      }
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,460px)_1fr]">
      <div className="space-y-5">
        <Card>
          <CardHeader
            title={RIDE_STATUS_LABELS[booking.status] ?? booking.status}
            description={<span className="font-mono text-xs">{booking.bookingNumber}</span>}
            action={
              <Badge tone={bookingStatusTone(booking.status)} dot pulse={booking.status === BookingStatusEnum.Pending}>
                {RIDE_STATUS_LABELS[booking.status]}
              </Badge>
            }
          />
          <CardBody className="space-y-4">
            {booking.status === BookingStatusEnum.Pending ? <SearchingForDriver booking={booking} /> : <DriverCard booking={booking} />}

            {booking.status === BookingStatusEnum.Arrived ? (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                Your driver is at the pickup point. Look for the plate above.
              </p>
            ) : null}

            <div className="space-y-3 rounded-xl border border-ink-100 p-4">
              <p className="flex gap-3 text-sm">
                <span
                  aria-hidden
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-900 text-[10px] font-bold text-white"
                >
                  A
                </span>
                <span className="text-ink-700">{booking.pickupAddress}</span>
              </p>
              <p className="flex gap-3 text-sm">
                <span
                  aria-hidden
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-400 text-[10px] font-bold text-ink-900"
                >
                  B
                </span>
                <span className="text-ink-700">{booking.dropAddress}</span>
              </p>
            </div>

            {cancelError ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {cancelError}
              </p>
            ) : null}

            <div className="flex gap-2">
              <Link href={`/customer/rides/${booking.id}`} className="flex-1">
                <Button variant="secondary" fullWidth>
                  Ride details
                </Button>
              </Link>
              {canCancel ? (
                <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" loading={cancel.isPending} onClick={cancelRide}>
                  Cancel ride
                </Button>
              ) : null}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Fare" description="Payable in cash at the end of the trip." />
          <CardBody className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-500">Distance</span>
              <span className="font-medium text-ink-900">{formatKm(booking.estimatedDistanceKm)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Base fare</span>
              <span className="font-medium text-ink-900">{formatMoney(booking.baseFare)}</span>
            </div>
            <div className="flex justify-between border-t border-ink-100 pt-2 font-bold text-ink-900">
              <span>Estimated total</span>
              <span>{formatMoney(booking.totalFare)}</span>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="hidden lg:block">
        <CardHeader title="What happens next" />
        <CardBody className="space-y-3 text-sm text-ink-600">
          <p>This page refreshes on its own as your ride moves along, so you can leave it open.</p>
          <p>Your driver will mark the trip finished at the destination, and the fare is recalculated from the distance actually driven.</p>
          <p>Pay in cash. Once it is settled you can rate the trip from your ride history.</p>
        </CardBody>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ screen */

export function BookRideScreen() {
  // Polls while mounted: a rider waiting for a driver should not have to refresh the page.
  const active = useActiveRide();

  if (active.isLoading) return <LoadingState label="Loading your ride" />;

  return (
    <>
        {/* <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {currentUser?.name ? `Welcome back, ${currentUser.name}` : 'Welcome back'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{today} · here is the fleet right now.</p>
      </div> */}
      
      {/* <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[28px]">{active.data ? 'Your current ride' : 'Where to?'}</h1>
        <p className="mt-1 text-sm text-ink-500">
          {active.data ? 'This page updates on its own as your ride progresses.' : 'Fares quoted up front. Verified drivers. Pay in cash.'}
        </p>
      </div> */}
      {active.data ? <ActiveRide booking={active.data} /> : <BookingForm />}
    </>
  );
}
