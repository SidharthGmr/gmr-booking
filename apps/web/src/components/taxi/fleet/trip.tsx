'use client';

import { messageOf } from '@/components/taxi/format';
import { Button, Card, CardBody, LoadingState } from '@/components/taxi/ui';
import { useFleetTrip, useFleetTripAction } from '@/hooks/service-hooks/useFleetService';
import { BRAND } from '@/data/theme.config';
import {
  FLEET_TRIP_CONFIRM_ACTIONS,
  FLEET_TRIP_NEXT_ACTION_LABELS,
  FleetBookingStatusEnum,
  FleetTripAction,
  FleetTripActionEnum,
  FleetTripLinkDto,
  FleetTripTypeEnum,
} from '@cms/types';
import { Car, CheckCircle2, Clock, Home, MapPin, Navigation, Phone, Play, Repeat, XCircle } from 'lucide-react';
import { useState } from 'react';
import { FleetStatusBadge, TripTypeBadge, fleetTime, formatFleetDate, formatSlot } from './fleet-ui';

/*
 * The driver's trip page, opened from the link the office sends on WhatsApp.
 *
 * No login: the token in the URL is the credential, and the API serves only what is
 * needed to drive the trip - no price, no internal notes. The page is built for one
 * thumb on a phone in a parked car: one big button, and the steps that end the
 * customer's ride ask for a second tap so a pocket press cannot complete a trip.
 */

const ACTION_ICONS: Record<FleetTripAction, typeof Play> = {
  START: Play,
  DROPPED: CheckCircle2,
  REACHED_DESTINATION: MapPin,
  COMPLETE: CheckCircle2,
  BACK_AT_BASE: Home,
};

const mapsUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

function PlaceRow({ label, address, marker }: { label: string; address: string; marker: 'A' | 'B' }) {
  return (
    <div className="flex items-start gap-3">
      <span
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
          marker === 'A' ? 'bg-brand-500' : 'bg-emerald-500'
        }`}
      >
        {marker}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
        <p className="text-sm text-ink-900">{address}</p>
      </div>
      <a
        href={mapsUrl(address)}
        target="_blank"
        rel="noreferrer"
        className="flex shrink-0 items-center gap-1 rounded-lg bg-ink-100 px-2.5 py-1.5 text-xs font-semibold text-ink-700 transition hover:bg-ink-200"
      >
        <Navigation className="h-3.5 w-3.5" /> Map
      </a>
    </div>
  );
}

/** The trip's milestones so far. The DTO carries no timestamps, so this is drawn from status. */
function Progress({ trip }: { trip: FleetTripLinkDto }) {
  const round = trip.tripType === FleetTripTypeEnum.RoundTrip;
  const started = trip.status === FleetBookingStatusEnum.OnTrip || trip.status === FleetBookingStatusEnum.Completed;
  const completed = trip.status === FleetBookingStatusEnum.Completed;
  const steps = [
    { label: 'Trip started', done: started },
    ...(round
      ? [
          { label: 'Reached destination', done: completed || trip.nextAction === FleetTripActionEnum.Complete },
          { label: 'Customer brought back', done: completed },
        ]
      : [
          { label: 'Customer dropped', done: completed || trip.isReturningEmpty },
          { label: 'Back at base', done: completed && !trip.isReturningEmpty },
        ]),
  ];
  return (
    <ol className="space-y-2">
      {steps.map((step) => (
        <li key={step.label} className="flex items-center gap-2 text-sm">
          {step.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Clock className="h-4 w-4 text-ink-300" />}
          <span className={step.done ? 'text-ink-900' : 'text-ink-400'}>{step.label}</span>
        </li>
      ))}
    </ol>
  );
}

export default function DriverTripScreen({ token }: { token: string }) {
  const trip = useFleetTrip(token);
  const act = useFleetTripAction(token);
  const [confirming, setConfirming] = useState<FleetTripAction | null>(null);

  const run = (action: FleetTripAction) => {
    if (FLEET_TRIP_CONFIRM_ACTIONS.includes(action) && confirming !== action) {
      setConfirming(action);
      return;
    }
    setConfirming(null);
    act.mutate(action);
  };

  let body: React.ReactNode;
  if (trip.isLoading) {
    body = <LoadingState label="Loading your trip" />;
  } else if (trip.isError || !trip.data) {
    body = (
      <Card>
        <CardBody className="py-10 text-center">
          <XCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />
          <p className="text-lg font-semibold text-ink-900">This trip link is not valid</p>
          <p className="mt-1 text-sm text-ink-500">It may have expired or been replaced. Ask the office to send the link again.</p>
        </CardBody>
      </Card>
    );
  } else {
    const t = trip.data;
    const finished = t.status === FleetBookingStatusEnum.Completed;
    const cancelled = t.status === FleetBookingStatusEnum.Cancelled;
    const Icon = t.nextAction ? ACTION_ICONS[t.nextAction] : Play;
    const isConfirming = t.nextAction != null && confirming === t.nextAction;

    body = (
      <div className="space-y-4">
        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-ink-500">{t.reference}</p>
                <p className="text-lg font-bold text-ink-900">
                  {formatFleetDate(t.bookingDate)} - {formatSlot(t)}
                </p>
              </div>
              <FleetStatusBadge status={t.status} />
            </div>

            <div className="flex flex-wrap gap-2">
              <TripTypeBadge tripType={t.tripType} returnAt={t.returnAt} />
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-ink-50 p-3">
              <Car className="h-5 w-5 text-ink-500" />
              <div>
                <p className="text-sm font-semibold text-ink-900">{t.carLabel}</p>
                <p className="font-mono text-xs text-ink-500">{t.registrationNumber}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Customer</p>
                <p className="text-base font-semibold text-ink-900">{t.customerName}</p>
              </div>
              <a
                href={`tel:${t.customerPhone}`}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <Phone className="h-4 w-4" /> Call
              </a>
            </div>

            <div className="space-y-3 border-t border-ink-100 pt-4">
              <PlaceRow label="Pickup" address={t.fromAddress} marker="A" />
              <PlaceRow label="Drop" address={t.toAddress} marker="B" />
              {t.returnAt && (
                <p className="flex items-center gap-2 text-sm text-violet-700">
                  <Repeat className="h-4 w-4" /> Bring the customer back - leave the destination at {fleetTime(t.returnAt)}
                </p>
              )}
            </div>
          </CardBody>
        </Card>

        {!cancelled && (
          <Card>
            <CardBody>
              <Progress trip={t} />
            </CardBody>
          </Card>
        )}

        {act.isError && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {messageOf(act.error, 'That did not go through. Try again.')}
          </p>
        )}

        {t.nextAction && (
          <div className="space-y-2">
            <Button className="h-14 w-full text-lg" loading={act.isPending} onClick={() => run(t.nextAction!)}>
              <Icon className="h-5 w-5" />
              {isConfirming ? `Yes - ${FLEET_TRIP_NEXT_ACTION_LABELS[t.nextAction].toLowerCase()}` : FLEET_TRIP_NEXT_ACTION_LABELS[t.nextAction]}
            </Button>
            {isConfirming && (
              <Button variant="secondary" className="w-full" onClick={() => setConfirming(null)}>
                Not yet
              </Button>
            )}
          </div>
        )}

        {cancelled && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">This booking was cancelled. Nothing to drive.</p>
        )}
        {finished && t.isReturningEmpty && (
          <p className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-ink-800">
            The office knows you are returning empty and may send you a return customer - keep your phone on. Tap &quot;Reached base&quot; when you
            are back.
          </p>
        )}
        {finished && !t.isReturningEmpty && t.nextAction === null && (
          <p className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-ink-800">
            Trip finished - thank you! Nothing more to do.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="flex h-14 items-center justify-between border-b border-ink-100 bg-white px-4">
        <span className="text-base font-bold text-ink-900">{BRAND.name}</span>
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">Driver trip</span>
      </header>
      <main className="mx-auto max-w-md px-4 py-5">{body}</main>
    </div>
  );
}
