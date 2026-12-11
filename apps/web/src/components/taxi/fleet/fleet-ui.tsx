'use client';

import { Badge, type BadgeTone } from '@/components/taxi/ui';
import {
  FLEET_BOOKING_STATUS_LABELS,
  FLEET_TIME_ZONE,
  FleetBookingDto,
  FleetBookingStatus,
  FleetBookingStatusEnum,
  FleetTripType,
  FleetTripTypeEnum,
  fleetBookableDates,
} from '@cms/types';
import { MoveRight, Repeat } from 'lucide-react';

/*
 * Shared language of the fleet screens: how a rental's status, slot and dates are shown,
 * and how the driver's trip link is built and sent.
 *
 * Everything time-shaped here goes through FLEET_TIME_ZONE. The slot columns are
 * timestamps, but the fleet thinks in wall-clock hours at the counter - a 10:00 booking is
 * 10:00 in the fleet's zone no matter where the manager's laptop happens to be.
 */

export const STATUS_TONES: Record<FleetBookingStatus, BadgeTone> = {
  CONFIRMED: 'blue',
  ON_TRIP: 'amber',
  COMPLETED: 'green',
  CANCELLED: 'red',
};

/** Block colours on the day schedule bars - stronger fills than the badges so thin slots stay visible. */
export const BLOCK_COLORS: Record<FleetBookingStatus, string> = {
  CONFIRMED: 'bg-sky-500/90 text-white',
  ON_TRIP: 'bg-amber-400 text-ink-900',
  COMPLETED: 'bg-emerald-500/80 text-white',
  CANCELLED: 'bg-ink-200 text-ink-500',
};

export function FleetStatusBadge({ status }: { status: FleetBookingStatus }) {
  return (
    <Badge tone={STATUS_TONES[status]} dot pulse={status === FleetBookingStatusEnum.OnTrip}>
      {FLEET_BOOKING_STATUS_LABELS[status]}
    </Badge>
  );
}

export function TripTypeBadge({ tripType, returnAt }: { tripType: FleetTripType; returnAt?: Date | string | null }) {
  return tripType === FleetTripTypeEnum.RoundTrip ? (
    <Badge tone="violet">
      <Repeat className="h-3 w-3" /> Round trip{returnAt ? ` - back ${fleetTime(returnAt)}` : ''}
    </Badge>
  ) : (
    <Badge>
      <MoveRight className="h-3 w-3" /> One way
    </Badge>
  );
}

/** HH:mm of a timestamp, on the fleet's wall clock. */
export const fleetTime = (value: Date | string): string =>
  new Intl.DateTimeFormat('en-GB', { timeZone: FLEET_TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value));

/** Minutes since the fleet-zone midnight, for positioning blocks on a 24-hour bar. */
export const minutesInFleetDay = (value: Date | string): number => {
  const [h, m] = fleetTime(value).split(':').map(Number);
  return h * 60 + m;
};

/** "Full day" or "10:00 - 14:00". */
export const formatSlot = (b: Pick<FleetBookingDto, 'isFullDay' | 'slotStart' | 'slotEnd'>): string =>
  b.isFullDay ? 'Full day' : `${fleetTime(b.slotStart)} - ${fleetTime(b.slotEnd)}`;

/** "Tue, 9 Dec" for a YYYY-MM-DD date (or a timestamp, read in the fleet zone). */
export const formatFleetDate = (value: Date | string): string => {
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : new Date(value);
  const timeZone = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? 'UTC' : FLEET_TIME_ZONE;
  return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone }).format(date);
};

/** The YYYY-MM-DD a timestamp falls on, in the fleet zone - for comparing against bookingDate. */
export const fleetDateOf = (value: Date | string): string => new Intl.DateTimeFormat('en-CA', { timeZone: FLEET_TIME_ZONE }).format(new Date(value));

/** Today / Tomorrow with their dates - the whole booking horizon. */
export const fleetDays = (): { value: string; label: string; sub: string }[] => {
  const [today, tomorrow] = fleetBookableDates();
  return [
    { value: today, label: 'Today', sub: formatFleetDate(today) },
    { value: tomorrow, label: 'Tomorrow', sub: formatFleetDate(tomorrow) },
  ];
};

/** Absolute URL of a booking's driver trip page. Browser-only, like everything on these screens. */
export const tripLinkUrl = (tripToken: string): string => `${window.location.origin}/trip/${tripToken}`;

/** wa.me link that opens WhatsApp with the trip brief and link ready to send to the driver. */
export function whatsAppTripUrl(b: FleetBookingDto): string {
  const phone = b.car.driverPhone.replace(/[^0-9]/g, '');
  const text =
    `Hi ${b.car.driverName}, your trip ${b.reference} (${b.car.registrationNumber}) on ${formatFleetDate(b.bookingDate)}, ${formatSlot(b).toLowerCase()}.\n` +
    `Customer: ${b.customerName} ${b.customerPhone}\nFrom: ${b.fromAddress}\nTo: ${b.toAddress}\n\n` +
    `Tap to run the trip from your phone: ${tripLinkUrl(b.tripToken)}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/** Segmented Today / Tomorrow picker, with an optional extra option mapped to undefined ("All dates"). */
export function DayToggle({ value, onChange, extra }: { value: string | undefined; onChange: (date: string | undefined) => void; extra?: string }) {
  const option = (key: string, active: boolean, label: string, sub: string | null, onClick: () => void) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      className={
        'flex flex-col items-start rounded-xl px-4 py-2 text-left transition ' +
        (active ? 'bg-ink-900 text-white shadow-sm' : 'text-ink-600 hover:bg-ink-100')
      }
    >
      <span className="text-sm font-semibold">{label}</span>
      {sub ? <span className={active ? 'text-xs text-ink-300' : 'text-xs text-ink-400'}>{sub}</span> : null}
    </button>
  );
  return (
    <div className="inline-flex gap-1 rounded-2xl border border-ink-100 bg-white p-1 shadow-card">
      {fleetDays().map((d) => option(d.value, value === d.value, d.label, d.sub, () => onChange(d.value)))}
      {extra ? option('all', value === undefined, extra, null, () => onChange(undefined)) : null}
    </div>
  );
}
