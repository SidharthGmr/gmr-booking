'use client';

import { useBookRide, useFareEstimate } from '@/hooks/service-hooks/useRideService';
import { type FareEstimateDto, type FareEstimateOptionDto } from '@cms/types';
import { ArrowDownUp, CarTaxiFront, Clock3, Info, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BookingMap } from '../booking-map';
import { PlacePicker, type PlacePoint } from '../place-picker';
import { formatKm, formatMinutes, formatMoney } from '../format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState } from '../ui';


export function BookingForm() {
  const [pickup, setPickup] = useState<PlacePoint | null>(null);
  const [drop, setDrop] = useState<PlacePoint | null>(null);
  const [chosenType, setChosenType] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [here, setHere] = useState<{ latitude: number; longitude: number } | null>(null);

  const REQUEST_TTL_MINUTES = 15;

 
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => setHere({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => {
        // Refused or unavailable: the map stays on its default view and search goes unbiased.
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    );
  }, []);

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

  const estimate = useFareEstimate(
    pickup && drop
      ? { pickupLatitude: pickup.latitude, pickupLongitude: pickup.longitude, dropLatitude: drop.latitude, dropLongitude: drop.longitude }
      : null
  );

  const options = estimate.data?.options ?? [];
  const selected = options.find((option) => option.vehicleTypeId === chosenType) ?? options.find((option) => option.isAvailable) ?? null;

  const book = useBookRide();
  const requestRide = () => {
    if (!pickup || !drop || !selected) return;
    book.mutate(
      {
        pickupAddress: pickup.address,
        pickupLatitude: pickup.latitude,
        pickupLongitude: pickup.longitude,
        dropAddress: drop.address,
        dropLatitude: drop.latitude,
        dropLongitude: drop.longitude,
        vehicleTypeId: selected.vehicleTypeId,
      },
      {
        onSuccess: () => setBookingError(null),
        onError: (error: unknown) => {
          // The API's message is shown as-is: it is written for riders ("you already have a
          // ride open"), not a stack trace. Anything unexpected falls back to plain words.
          const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
          setBookingError(message ?? 'We could not book that ride. Please try again.');
        },
      }
    );
  };

  return (
    <>
      <div className="grid grid-cols-8 gap-6">
        <div className="col-span-3 space-y-2">
          <Card>
            <CardBody className="space-y-2">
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
                  {/* <CardHeader title="Choose a cab" description={`${formatKm(estimate.data!.estimatedDistanceKm)} to your destination`} /> */}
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
                  onClick={requestRide}
                >
                  Request this ride
                </Button>
              </div>
            )
          ) : (
            <Card>
              <EmptyState
                title="Tell us where you are going"
                body="Pick a pickup point and a destination, and we will show you the fare before you book."
              />
            </Card>
          )}

          <Card>
            <CardHeader title="How it works" description="Cash fares, quoted up front." />
            <CardBody className="space-y-4 text-sm text-ink-600">
              <ul className='gap-1.5'>
                <li>Enter your pickup and destination. We quote every cab class before you commit.</li>
                <li>Drivers nearby see your request. The first to accept it is your driver, and you get their name, plate and phone number.</li>
                <li>Pay the driver in cash at the end. The fare is recalculated from the distance actually driven.</li>
              </ul> 
              <small className="flex items-start gap-1.5 border-t border-ink-100 pt-4 ">
                <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                If no driver accepts within {REQUEST_TTL_MINUTES} minutes, we cancel the request so you are free to book again.
              </small>
            </CardBody>
          </Card>
        </div>
        <div className="col-span-3  hidden space-y-5 lg:block">
          <BookingMap pickup={pickup} drop={drop} here={here} />
        </div>
         
      </div>
    </>

  );
}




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
