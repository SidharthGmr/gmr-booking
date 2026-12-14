import {
  DRIVER_TRIP_ACTION_LABELS,
  DriverTripAction,
  FleetBookingStatus,
  FleetReturnState,
  FleetTripType,
  type IDriverTrip,
  type IFleetPlace,
} from '@taxi/shared';
import { Car, CheckCircle2, Clock, Home, MapPin, Navigation, Phone, Play, Repeat, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Logo } from '@/components/common/Logo';
import { FleetStatusBadge, formatFleetDate, formatSlot, ReturnStateBadge, TripTypeBadge } from '@/components/fleet/fleet-ui';
import { Alert, Button, Card, Spinner } from '@/components/ui';
import { useDriverTrip, useDriverTripAction } from '@/hooks/service-hooks/useFleetService';
import { ApiClientError, getErrorMessage } from '@/services/api-client';
import { formatTime } from '@/lib/utils';

const ACTION_ICONS: Record<DriverTripAction, typeof Play> = {
  START: Play,
  DROPPED: CheckCircle2,
  REACHED_DESTINATION: MapPin,
  COMPLETE: CheckCircle2,
  BACK_AT_BASE: Home,
};

/** Steps that end the customer's ride — ask once more so a stray tap doesn't complete it. */
const NEEDS_CONFIRM: DriverTripAction[] = [DriverTripAction.DROPPED, DriverTripAction.COMPLETE];

const mapsUrl = (p: IFleetPlace) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    p.latitude != null && p.longitude != null ? `${p.latitude},${p.longitude}` : p.address,
  )}`;

function PlaceRow({ label, place, marker }: { label: string; place: IFleetPlace; marker: 'A' | 'B' }) {
  return (
    <div className="flex items-start gap-3">
      <span className={marker === 'A' ? 'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-400 text-[11px] font-bold' : 'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[11px] font-bold'}>
        {marker}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
        <p className="text-sm text-ink-900">{place.address}</p>
      </div>
      <a href={mapsUrl(place)} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 rounded-lg bg-ink-100 px-2.5 py-1.5 text-xs font-semibold text-ink-700">
        <Navigation className="h-3.5 w-3.5" /> Map
      </a>
    </div>
  );
}

function Progress({ trip }: { trip: IDriverTrip }) {
  const round = trip.tripType === FleetTripType.ROUND_TRIP;
  const steps = [
    { label: 'Trip started', at: trip.startedAt },
    { label: round ? 'Reached destination' : 'Customer dropped', at: trip.droppedAt },
    ...(round ? [{ label: 'Back with customer', at: trip.completedAt }] : []),
  ];
  return (
    <ol className="space-y-2">
      {steps.map((s) => (
        <li key={s.label} className="flex items-center gap-2 text-sm">
          {s.at ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Clock className="h-4 w-4 text-ink-300" />}
          <span className={s.at ? 'text-ink-900' : 'text-ink-400'}>{s.label}</span>
          {s.at && <span className="ml-auto text-xs text-ink-500">{formatTime(s.at)}</span>}
        </li>
      ))}
    </ol>
  );
}

export function DriverTripPage() {
  const { token = '' } = useParams<{ token: string }>() ?? {};
  const { data: trip, isLoading, error } = useDriverTrip(token);
  const act = useDriverTripAction(token);
  const [confirming, setConfirming] = useState<DriverTripAction | null>(null);

  const run = (action: DriverTripAction) => {
    if (NEEDS_CONFIRM.includes(action) && confirming !== action) return setConfirming(action);
    setConfirming(null);
    act.mutate(action);
  };

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  } else if (error || !trip) {
    const status = error instanceof ApiClientError ? error.status : undefined;
    body = (
      <Card className="p-6 text-center">
        <XCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />
        <p className="text-lg font-semibold text-ink-900">{status === 404 ? 'This trip link is not valid' : 'Trip not available'}</p>
        <p className="mt-1 text-sm text-ink-500">{status === 404 ? 'Please ask the office to send the link again.' : getErrorMessage(error)}</p>
      </Card>
    );
  } else {
    const oneWay = trip.tripType === FleetTripType.ONE_WAY;
    const finished = trip.status === FleetBookingStatus.COMPLETED;
    body = (
      <div className="space-y-4">
        <Card className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold text-ink-500">{trip.bookingNumber}</p>
              <p className="text-lg font-bold text-ink-900">
                {formatFleetDate(trip.bookingDate)} · {formatSlot(trip)}
              </p>
            </div>
            <FleetStatusBadge status={trip.status} />
          </div>
          <div className="flex flex-wrap gap-2">
            <TripTypeBadge tripType={trip.tripType} returnTime={trip.returnTime} />
            {trip.returnState && <ReturnStateBadge state={trip.returnState} />}
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-ink-50 p-3">
            <Car className="h-5 w-5 text-ink-500" />
            <div>
              <p className="text-sm font-semibold text-ink-900">
                {trip.car.make} {trip.car.model} · {trip.car.color}
              </p>
              <p className="font-mono text-xs text-ink-500">{trip.car.plateNumber}</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Customer</p>
              <p className="text-base font-semibold text-ink-900">{trip.customerName}</p>
            </div>
            <a href={`tel:${trip.customerPhone}`} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white">
              <Phone className="h-4 w-4" /> Call
            </a>
          </div>
          <div className="space-y-3 border-t border-ink-100 pt-4">
            <PlaceRow label="Pickup" place={trip.from} marker="A" />
            <PlaceRow label="Drop" place={trip.to} marker="B" />
            {trip.returnTime && (
              <p className="flex items-center gap-2 text-sm text-violet-700">
                <Repeat className="h-4 w-4" /> Bring the customer back — leave the destination at {trip.returnTime}
              </p>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <Progress trip={trip} />
        </Card>

        {act.error && <Alert tone="danger">{getErrorMessage(act.error)}</Alert>}

        {trip.nextActions.map((action) => {
          const Icon = ACTION_ICONS[action];
          const isConfirming = confirming === action;
          return (
            <div key={action} className="space-y-2">
              <Button
                size="lg"
                fullWidth
                variant={isConfirming ? 'success' : action === DriverTripAction.START ? 'primary' : 'dark'}
                icon={<Icon className="h-5 w-5" />}
                loading={act.isPending}
                onClick={() => run(action)}
                className="h-14 text-lg"
              >
                {isConfirming ? `Yes — ${DRIVER_TRIP_ACTION_LABELS[action].toLowerCase()}` : DRIVER_TRIP_ACTION_LABELS[action]}
              </Button>
              {isConfirming && (
                <Button size="md" fullWidth variant="ghost" onClick={() => setConfirming(null)}>
                  Not yet
                </Button>
              )}
            </div>
          );
        })}

        {trip.status === FleetBookingStatus.CONFIRMED && trip.nextActions.length === 0 && (
          <Alert tone="info">This trip is on {formatFleetDate(trip.bookingDate)}. The Start button will appear on that day.</Alert>
        )}
        {finished && oneWay && trip.returnState === FleetReturnState.RETURNING_EMPTY && (
          <Alert tone="warning" title="Office notified">
            The office knows you are returning empty and may send you a return customer — keep your phone on. Tap “Reached base” when you are back.
          </Alert>
        )}
        {finished && trip.returnState === FleetReturnState.RETURN_BOOKED && (
          <Alert tone="success" title="Return customer booked">The office has booked a customer for your way back — you’ll get a new trip link.</Alert>
        )}
        {finished && trip.nextActions.length === 0 && trip.returnState !== FleetReturnState.RETURN_BOOKED && (
          <Alert tone="success" title="Trip finished">Thank you! Nothing more to do on this trip.</Alert>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="flex h-14 items-center justify-between border-b border-ink-100 bg-white px-4">
        <Logo to={`/trip/${token}`} />
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">Driver trip</span>
      </header>
      <main className="mx-auto max-w-md px-4 py-5">{body}</main>
    </div>
  );
}
