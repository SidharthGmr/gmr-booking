'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import {
  BookingStatusEnum,
  CUSTOMER_CANCELLABLE_STATUSES,
  RIDE_STATUS_LABELS,
  type BookingDto,
  type FareEstimateDto,
  type FareEstimateOptionDto,
  type PlacePointLike,
} from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownUp, CarTaxiFront, Clock3, Info, Phone, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PlacePicker, type PlacePoint } from '../place-picker';
import { bookingStatusTone, formatKm, formatMinutes, formatMoney, timeAgo } from '../format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

/** How long the API holds an unclaimed request open. Mirrors REQUEST_TTL_MINUTES server-side. */
const REQUEST_TTL_MINUTES = 15;

/* ------------------------------------------------------------------ booking */

function FareOption({ option, selected, onSelect }: { option: FareEstimateOptionDto; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={!option.isAvailable}
      aria-pressed={selected}
      className={[
        'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition',
        selected ? 'border-brand-400 bg-brand-50 ring-2 ring-brand-200' : 'border-ink-200 bg-white hover:border-ink-300',
        option.isAvailable ? '' : 'cursor-not-allowed opacity-50',
      ].join(' ')}
    >
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-600">
        <CarTaxiFront className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold text-ink-900">{option.vehicleTypeName}</span>
          {!option.isAvailable ? <Badge tone="neutral">None on the road</Badge> : null}
        </span>
        <span className="mt-0.5 flex items-center gap-3 text-xs text-ink-500">
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {option.passengerCapacity}
          </span>
          {option.minimumFareApplied ? <span>Minimum fare</span> : null}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-lg font-extrabold text-ink-900">{formatMoney(option.totalFare)}</span>
        <span className="block text-[11px] text-ink-500">cash</span>
      </span>
    </button>
  );
}

function FareBreakdown({ estimate, option }: { estimate: FareEstimateDto; option: FareEstimateOptionDto }) {
  const rows: Array<[string, string]> = [
    ['Base fare', formatMoney(option.baseFare)],
    ['Distance', formatMoney(option.distanceFare)],
  ];
  if (option.nightSurcharge > 0) rows.push(['Night surcharge', formatMoney(option.nightSurcharge)]);
  if (option.taxAmount > 0) rows.push(['Tax', formatMoney(option.taxAmount)]);

  return (
    <Card>
      <CardHeader
        title={`${option.vehicleTypeName} - ${formatMoney(option.totalFare)}`}
        description={`${formatKm(estimate.estimatedDistanceKm)} - about ${formatMinutes(estimate.estimatedDurationMinutes)}`}
      />
      <CardBody className="space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between text-sm">
            <span className="text-ink-500">{label}</span>
            <span className="font-medium text-ink-900">{value}</span>
          </div>
        ))}
        <div className="flex justify-between border-t border-ink-100 pt-2 text-sm font-bold text-ink-900">
          <span>Total, payable in cash</span>
          <span>{formatMoney(option.totalFare)}</span>
        </div>
        {/* Said plainly because it is true: the distance is straight-line, so the final
            fare can differ once the driver has actually driven it. */}
        <p className="flex items-start gap-1.5 pt-1 text-xs text-ink-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Estimated from the straight-line distance. The final fare is worked out from the distance actually driven.
        </p>
      </CardBody>
    </Card>
  );
}

function BookingForm() {
  const queryClient = useQueryClient();
  const [pickup, setPickup] = useState<PlacePoint | null>(null);
  const [drop, setDrop] = useState<PlacePoint | null>(null);
  const [chosenType, setChosenType] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [here, setHere] = useState<{ latitude: number; longitude: number } | null>(null);

  /**
   * Centring on the rider.
   *
   * Only ever on a tap, never on page load: a silent location prompt the moment a page
   * opens is the kind of thing people refuse once and then cannot easily grant again.
   * The address is left as plain "Current location" rather than reverse-geocoded, because
   * the fare is computed from the coordinates and those are exact.
   */
  const useMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('This browser cannot share your location.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        setHere(point);
        setPickup({ address: 'Current location', ...point });
        setLocating(false);
      },
      () => {
        setLocationError('We could not get your location. Type the pickup address instead.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    );
  };

  const swap = () => {
    setPickup(drop);
    setDrop(pickup);
  };

  const estimate = useQuery({
    queryKey: ['ride-estimate', pickup?.latitude, pickup?.longitude, drop?.latitude, drop?.longitude],
    enabled: Boolean(pickup && drop),
    queryFn: async () => {
      const response = await unitOfService.RideService.estimate({
        pickupLatitude: pickup!.latitude,
        pickupLongitude: pickup!.longitude,
        dropLatitude: drop!.latitude,
        dropLongitude: drop!.longitude,
      });
      return response.data.data as FareEstimateDto;
    },
  });

  const options = estimate.data?.options ?? [];
  const selected = options.find((option) => option.vehicleTypeId === chosenType) ?? options.find((option) => option.isAvailable) ?? null;

  const book = useMutation({
    mutationFn: async () => {
      if (!pickup || !drop || !selected) throw new Error('Choose a pickup, a destination and a cab.');
      const response = await unitOfService.RideService.book({
        pickupAddress: pickup.address,
        pickupLatitude: pickup.latitude,
        pickupLongitude: pickup.longitude,
        dropAddress: drop.address,
        dropLatitude: drop.latitude,
        dropLongitude: drop.longitude,
        vehicleTypeId: selected.vehicleTypeId,
      });
      return response.data.data as BookingDto;
    },
    onSuccess: () => {
      setBookingError(null);
      void queryClient.invalidateQueries({ queryKey: ['ride-active'] });
      void queryClient.invalidateQueries({ queryKey: ['my-rides'] });
    },
    onError: (error: unknown) => {
      // The API's message is shown as-is: it is written for riders ("you already have a
      // ride open"), not a stack trace. Anything unexpected falls back to plain words.
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setBookingError(message ?? 'We could not book that ride. Please try again.');
    },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,460px)_1fr]">
      <div className="space-y-5">
        <Card>
          <CardBody className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-ink-900">Where are you going?</h2>
              <p className="text-sm text-ink-500">Search for an address, or use your current location.</p>
            </div>

            <PlacePicker
              label="Pickup"
              marker="A"
              value={pickup}
              onChange={setPickup}
              placeholder="Where should we pick you up?"
              near={here}
              onUseMyLocation={useMyLocation}
              locating={locating}
            />

            <div className="flex justify-center">
              <button
                type="button"
                onClick={swap}
                disabled={!pickup && !drop}
                className="-my-1 rounded-full border border-ink-200 bg-white p-1.5 text-ink-500 hover:bg-ink-50 disabled:opacity-40"
                aria-label="Swap pickup and destination"
              >
                <ArrowDownUp className="h-4 w-4" />
              </button>
            </div>

            <PlacePicker label="Destination" marker="B" value={drop} onChange={setDrop} placeholder="Where to?" near={pickup ?? here} />

            {locationError ? <p className="text-xs text-amber-700">{locationError}</p> : null}
          </CardBody>
        </Card>

        {pickup && drop ? (
          estimate.isLoading ? (
            <Card>
              <LoadingState label="Pricing your trip" />
            </Card>
          ) : estimate.isError ? (
            <Card>
              <ErrorState title="We cannot price this trip" body="Check the two addresses and try again." onRetry={() => void estimate.refetch()} />
            </Card>
          ) : options.length === 0 ? (
            <Card>
              <EmptyState title="No cab classes are available" body="Nothing is published for booking just now. Please call us instead." />
            </Card>
          ) : (
            <div className="space-y-4">
              <Card>
                <CardHeader title="Choose a cab" description={`${formatKm(estimate.data!.estimatedDistanceKm)} to your destination`} />
                <CardBody className="space-y-2">
                  {options.map((option) => (
                    <FareOption
                      key={option.vehicleTypeId}
                      option={option}
                      selected={selected?.vehicleTypeId === option.vehicleTypeId}
                      onSelect={() => setChosenType(option.vehicleTypeId)}
                    />
                  ))}
                </CardBody>
              </Card>

              {selected ? <FareBreakdown estimate={estimate.data!} option={selected} /> : null}

              {bookingError ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  {bookingError}
                </p>
              ) : null}

              <Button
                size="lg"
                fullWidth
                disabled={!selected?.isAvailable}
                loading={book.isPending}
                icon={<CarTaxiFront className="h-5 w-5" />}
                onClick={() => book.mutate()}
              >
                Request this ride
              </Button>
            </div>
          )
        ) : (
          <Card>
            <EmptyState title="Tell us where you are going" body="Pick a pickup point and a destination, and we will show you the fare before you book." />
          </Card>
        )}
      </div>

      <Card className="hidden lg:block">
        <CardHeader title="How it works" description="Cash fares, quoted up front." />
        <CardBody className="space-y-4 text-sm text-ink-600">
          <p className="flex gap-3">
            <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-400 text-xs font-bold text-ink-900">
              1
            </span>
            Enter your pickup and destination. We quote every cab class before you commit.
          </p>
          <p className="flex gap-3">
            <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-400 text-xs font-bold text-ink-900">
              2
            </span>
            Drivers nearby see your request. The first to accept it is your driver, and you get their name, plate and phone number.
          </p>
          <p className="flex gap-3">
            <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-400 text-xs font-bold text-ink-900">
              3
            </span>
            Pay the driver in cash at the end. The fare is recalculated from the distance actually driven.
          </p>
          <p className="flex items-start gap-1.5 border-t border-ink-100 pt-4 text-xs text-ink-500">
            <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            If no driver accepts within {REQUEST_TTL_MINUTES} minutes, we cancel the request so you are free to book again.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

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
        <p className="truncate font-semibold text-ink-900">{driver.fullName}</p>
        <p className="truncate text-sm text-ink-500">
          {booking.vehicle ? `${booking.vehicle.registrationNumber}${booking.vehicle.make ? ` - ${booking.vehicle.make}` : ''}` : 'Cab details to follow'}
        </p>
      </div>
      {driver.phoneNumber ? (
        <a
          href={`tel:${driver.phoneNumber}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-white hover:bg-ink-800"
          aria-label={`Call ${driver.fullName}`}
        >
          <Phone className="h-4 w-4" />
        </a>
      ) : null}
    </div>
  );
}

function ActiveRide({ booking }: { booking: BookingDto }) {
  const queryClient = useQueryClient();
  const [cancelError, setCancelError] = useState<string | null>(null);
  const canCancel = CUSTOMER_CANCELLABLE_STATUSES.includes(booking.status);

  const cancel = useMutation({
    mutationFn: async () => unitOfService.RideService.cancel(booking.id, { cancellationReason: 'Cancelled by the rider' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ride-active'] });
      void queryClient.invalidateQueries({ queryKey: ['my-rides'] });
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setCancelError(message ?? 'We could not cancel that ride.');
    },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,460px)_1fr]">
      <div className="space-y-5">
        <Card>
          <CardHeader
            title={RIDE_STATUS_LABELS[booking.status] ?? booking.status}
            description={<span className="font-mono text-xs">{booking.bookingNumber}</span>}
            action={<Badge tone={bookingStatusTone(booking.status)} dot pulse={booking.status === BookingStatusEnum.Pending}>{RIDE_STATUS_LABELS[booking.status]}</Badge>}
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
                <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-900 text-[10px] font-bold text-white">
                  A
                </span>
                <span className="text-ink-700">{booking.pickupAddress}</span>
              </p>
              <p className="flex gap-3 text-sm">
                <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-400 text-[10px] font-bold text-ink-900">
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
                <Button
                  variant="ghost"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  loading={cancel.isPending}
                  onClick={() => cancel.mutate()}
                >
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
  const active = useQuery({
    queryKey: ['ride-active'],
    queryFn: async () => (await unitOfService.RideService.getActive()).data.data ?? null,
    // A rider waiting for a driver should not have to refresh the page to find out.
    refetchInterval: 15_000,
  });

  if (active.isLoading) return <LoadingState label="Loading your ride" />;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[28px]">{active.data ? 'Your current ride' : 'Where to?'}</h1>
        <p className="mt-1 text-sm text-ink-500">
          {active.data ? 'This page updates on its own as your ride progresses.' : 'Fares quoted up front. Verified drivers. Pay in cash.'}
        </p>
      </div>
      {active.data ? <ActiveRide booking={active.data} /> : <BookingForm />}
    </>
  );
}
