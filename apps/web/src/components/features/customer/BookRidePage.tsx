import {
  BOOKING_REQUEST_TTL_MINUTES,
  BOOKING_STATUS_LABELS,
  CUSTOMER_CANCELLABLE_STATUSES,
  type IBooking,
  type ICoordinates,
  type LocationInputDto,
} from '@taxi/shared';
import { ArrowDownUp, CarTaxiFront, ExternalLink, Info } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { BookingTimeline } from '@/components/booking/BookingTimeline';
import { CancelRideDialog } from '@/components/booking/CancelRideDialog';
import { FareBreakdown } from '@/components/booking/FareBreakdown';
import { LocationSearchField } from '@/components/booking/LocationSearchField';
import { DriverCard } from '@/components/booking/PersonCard';
import { RouteMap } from '@/components/booking/RouteMap';
import { StartOtpCard } from '@/components/booking/StartOtpCard';
import { RouteSummary } from '@/components/booking/RouteSummary';
import { BookingStatusBadge } from '@/components/common/StatusBadge';
import { Alert, Button, Card, CardBody, CardHeader, PageLoader, Skeleton } from '@/components/ui';
import { useUserLocation } from '@/hooks/useUserLocation';
import { useAuth } from '@/hooks/useAuth';
import { useActiveBooking, useCreateBooking } from '@/hooks/service-hooks/useBookingService';
import { useLiveDriverLocation } from '@/hooks/useLiveDriverLocation';
import { useFareEstimate } from '@/hooks/service-hooks/useFareService';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { getErrorMessage } from '@/services/api-client';
import { timeAgo } from '@/lib/utils';

type Field = 'pickup' | 'dropoff';

function BookingForm() {
  const [pickup, setPickup] = useState<LocationInputDto | null>(null);
  const [dropoff, setDropoff] = useState<LocationInputDto | null>(null);
  const [activeField, setActiveField] = useState<Field>('pickup');
  const [locating, setLocating] = useState(false);
  const { location: userLocation } = useUserLocation();
  const createBooking = useCreateBooking();

  const estimateRequest = useMemo(
    () =>
      pickup && dropoff
        ? {
            pickup: { latitude: pickup.latitude, longitude: pickup.longitude },
            dropoff: { latitude: dropoff.latitude, longitude: dropoff.longitude },
          }
        : null,
    [pickup, dropoff],
  );
  const estimate = useFareEstimate(estimateRequest);

  const setPoint = useCallback(
    (field: Field, value: LocationInputDto | null) => {
      if (field === 'pickup') {
        setPickup(value);
        if (value && !dropoff) setActiveField('dropoff');
      } else {
        setDropoff(value);
      }
    },
    [dropoff],
  );

  const onMapClick = async (point: ICoordinates) => {
    const field = activeField;
    const location = await container.get<IUnitOfService>(TYPES.IUnitOfService).GeocodingService.reverse(point);
    setPoint(field, location);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not available in this browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const location = await container.get<IUnitOfService>(TYPES.IUnitOfService).GeocodingService.reverse({ latitude: coords.latitude, longitude: coords.longitude });
        setPoint('pickup', location);
        setLocating(false);
      },
      () => {
        toast.error('We couldn’t get your location. Search for it or tap the map instead.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const swap = () => {
    setPickup(dropoff);
    setDropoff(pickup);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="space-y-5">
        <Card>
          <CardBody className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-ink-900">Where are you going?</h2>
              <p className="text-sm text-ink-500">Search an address, or tap the map to drop a pin.</p>
            </div>
            <LocationSearchField
              label="Pickup"
              marker="A"
              value={pickup}
              onChange={(v) => setPoint('pickup', v)}
              onFocus={() => setActiveField('pickup')}
              isActive={activeField === 'pickup'}
              near={userLocation ?? undefined}
              placeholder="Where should we pick you up?"
              onUseMyLocation={useMyLocation}
              locating={locating}
            />
            <div className="flex justify-center">
              <button
                type="button"
                onClick={swap}
                disabled={!pickup && !dropoff}
                className="-my-2 rounded-full border border-ink-200 bg-white p-1.5 text-ink-500 hover:bg-ink-50 disabled:opacity-40"
                aria-label="Swap pickup and drop-off"
              >
                <ArrowDownUp className="h-4 w-4" />
              </button>
            </div>
            <LocationSearchField
              label="Drop-off"
              marker="B"
              value={dropoff}
              onChange={(v) => setPoint('dropoff', v)}
              onFocus={() => setActiveField('dropoff')}
              isActive={activeField === 'dropoff'}
              near={pickup ?? userLocation ?? undefined}
              placeholder="Where to?"
            />
            <p className="flex items-center gap-1.5 text-xs text-ink-500">
              <Info className="h-3.5 w-3.5" />
              Tapping the map sets the <strong className="text-ink-700">{activeField === 'pickup' ? 'pickup' : 'drop-off'}</strong>{' '}
              point.
            </p>
          </CardBody>
        </Card>

        {estimateRequest &&
          (estimate.isLoading ? (
            <Skeleton className="h-52 rounded-2xl" />
          ) : estimate.isError ? (
            <Alert tone="warning" title="We can’t price this trip">
              {getErrorMessage(estimate.error)}
            </Alert>
          ) : estimate.data ? (
            <div className="animate-fade-in space-y-4">
              <FareBreakdown
                distanceKm={estimate.data.distanceKm}
                durationMin={estimate.data.estimatedDurationMin}
                baseFare={estimate.data.baseFare}
                perKmRate={estimate.data.perKmRate}
                minimumFare={estimate.data.minimumFare}
                total={estimate.data.estimatedFare}
              />
              <Button
                size="lg"
                fullWidth
                loading={createBooking.isPending}
                icon={<CarTaxiFront className="h-5 w-5" />}
                onClick={() => pickup && dropoff && createBooking.mutate({ pickup, dropoff })}
              >
                Request ride
              </Button>
            </div>
          ) : null)}
      </div>

      <RouteMap pickup={pickup} dropoff={dropoff} onMapClick={onMapClick} className="h-[420px] lg:h-[calc(100vh-180px)]" />
    </div>
  );
}

function SearchingForDriver({ booking }: { booking: IBooking }) {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <div className="relative flex h-24 w-24 items-center justify-center">
        <span className="absolute h-full w-full animate-ping2 rounded-full bg-brand-300/60" />
        <span className="absolute h-16 w-16 animate-ping2 rounded-full bg-brand-300/60 [animation-delay:400ms]" />
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-brand-400">
          <CarTaxiFront className="h-7 w-7 text-ink-900" />
        </span>
      </div>
      <p className="mt-5 text-lg font-bold text-ink-900">Finding a driver near you…</p>
      <p className="mt-1 max-w-xs text-sm text-ink-500">
        Requested {timeAgo(booking.requestedAt)}. Nearby drivers can see your request — the first to accept is
        assigned. If no one accepts within {BOOKING_REQUEST_TTL_MINUTES} minutes we’ll cancel it automatically.
      </p>
    </div>
  );
}

function ActiveRide({ booking }: { booking: IBooking }) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const canCancel = CUSTOMER_CANCELLABLE_STATUSES.includes(booking.status);
  // Nothing to follow until a driver is on the ride.
  const driverLocation = useLiveDriverLocation(booking.id, !!booking.driverId);

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="space-y-5">
        <Card>
          <CardHeader
            title={BOOKING_STATUS_LABELS[booking.status]}
            description={<span className="font-mono text-xs">{booking.bookingNumber}</span>}
            action={<BookingStatusBadge status={booking.status} />}
          />
          <CardBody className="space-y-5">
            {booking.status === 'REQUESTED' ? (
              <SearchingForDriver booking={booking} />
            ) : (
              booking.driver && <DriverCard driver={booking.driver} vehicle={booking.vehicle} />
            )}
            {driverLocation && booking.status !== 'ARRIVED' && (
              <p className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                Following your driver live on the map
              </p>
            )}
            {booking.status === 'ARRIVED' && (
              <Alert tone="success" title="Your driver is here">
                Look for the plate number above and head to the pickup point.
              </Alert>
            )}
            <StartOtpCard booking={booking} />
            <RouteSummary pickup={booking.pickupLocation} dropoff={booking.dropoffLocation} />
            <div className="flex gap-2">
              <Link href={`/customer/rides/${booking.id}`} className="flex-1">
                <Button variant="secondary" fullWidth icon={<ExternalLink className="h-4 w-4" />}>
                  Ride details
                </Button>
              </Link>
              {canCancel && (
                <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setCancelOpen(true)}>
                  Cancel ride
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
        <FareBreakdown
          distanceKm={booking.distanceKm}
          durationMin={booking.estimatedDurationMin}
          baseFare={booking.baseFare}
          perKmRate={booking.perKmRate}
          total={booking.estimatedFare}
          label="Fare (cash)"
        />
        <Card>
          <CardHeader title="Trip progress" />
          <CardBody>
            <BookingTimeline booking={booking} />
          </CardBody>
        </Card>
      </div>
      <RouteMap
        pickup={booking.pickupLocation}
        dropoff={booking.dropoffLocation}
        driver={driverLocation}
        className="h-[420px] lg:h-[calc(100vh-180px)]"
      />
      <CancelRideDialog bookingId={booking.id} open={cancelOpen} onClose={() => setCancelOpen(false)} />
    </div>
  );
}

export function BookRidePage() {
  const { user } = useAuth();
  const { data: active, isLoading } = useActiveBooking();

  if (isLoading) return <PageLoader />;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[28px]">
          {active ? 'Your current ride' : `Where to, ${user?.name.split(' ')[0]}?`}
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          {active ? 'This page updates automatically as your ride progresses.' : 'Upfront fares. Verified drivers. Pay in cash.'}
        </p>
      </div>
      {active ? <ActiveRide booking={active} /> : <BookingForm />}
    </>
  );
}
