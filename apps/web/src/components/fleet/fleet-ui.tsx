import {
  FLEET_BLOCKING_STATUSES,
  FLEET_BOOKING_STATUS_LABELS,
  FLEET_RETURN_STATE_LABELS,
  FleetBookingStatus,
  FleetBookingType,
  FleetReturnState,
  FleetTripType,
  getFleetAllowedDates,
  type IFleetBooking,
} from '@taxi/shared';
import { MoveRight, Repeat } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui';
import { env } from '@/config/env';

const STATUS_TONES: Record<FleetBookingStatus, BadgeTone> = {
  CONFIRMED: 'blue',
  ONGOING: 'amber',
  COMPLETED: 'green',
  CANCELLED: 'red',
};

export function FleetStatusBadge({ status }: { status: FleetBookingStatus }) {
  return (
    <Badge tone={STATUS_TONES[status]} dot pulse={status === FleetBookingStatus.ONGOING}>
      {FLEET_BOOKING_STATUS_LABELS[status]}
    </Badge>
  );
}

export function TripTypeBadge({ tripType, returnTime }: { tripType: FleetTripType; returnTime?: string | null }) {
  return tripType === FleetTripType.ROUND_TRIP ? (
    <Badge tone="violet">
      <Repeat className="h-3 w-3" /> Round trip{returnTime ? ` · back ${returnTime}` : ''}
    </Badge>
  ) : (
    <Badge>
      <MoveRight className="h-3 w-3" /> One way
    </Badge>
  );
}

const RETURN_TONES: Record<FleetReturnState, BadgeTone> = {
  RETURNING_EMPTY: 'amber',
  RETURN_BOOKED: 'green',
  BACK_AT_BASE: 'neutral',
};

export function ReturnStateBadge({ state }: { state: FleetReturnState }) {
  return (
    <Badge tone={RETURN_TONES[state]} pulse={state === FleetReturnState.RETURNING_EMPTY} dot>
      {FLEET_RETURN_STATE_LABELS[state]}
    </Badge>
  );
}

/** Absolute URL of a booking's driver trip page. */
export const driverLinkUrl = (path: string) =>
  typeof window === 'undefined' ? path : `${window.location.origin}${path}`;

/** wa.me link that opens WhatsApp with the trip link ready to send to the driver. */
export function whatsAppTripUrl(b: IFleetBooking) {
  const phone = b.driver.phone.replace(/[^0-9]/g, '');
  const text =
    `Hi ${b.driver.name}, your trip ${b.bookingNumber} (${b.car.plateNumber}) on ${formatFleetDate(b.bookingDate)}, ${formatSlot(b)}.\n` +
    `Customer: ${b.customerName} ${b.customerPhone}\nFrom: ${b.from.address}\nTo: ${b.to.address}\n\n` +
    `Tap to start the trip and report the drop: ${driverLinkUrl(b.driverLink)}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/** "Full day" or "10:00 – 14:00" */
export const formatSlot = (b: Pick<IFleetBooking, 'type' | 'startTime' | 'endTime'>) =>
  b.type === FleetBookingType.FULL_DAY ? 'Full day' : `${b.startTime} – ${b.endTime}`;

/** "Tue, 9 Dec" for a YYYY-MM-DD date. */
export const formatFleetDate = (date: string) =>
  new Intl.DateTimeFormat(env.locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

/** Today / Tomorrow with their dates in the fleet time zone. */
export function useFleetDays() {
  const [today, tomorrow] = getFleetAllowedDates();
  return [
    { value: today, label: 'Today', sub: formatFleetDate(today) },
    { value: tomorrow, label: 'Tomorrow', sub: formatFleetDate(tomorrow) },
  ];
}

export interface SlotRequest {
  type: FleetBookingType;
  startTime?: string | null;
  endTime?: string | null;
}

/** Same rule as the API: full day clashes with anything; slots clash when they overlap. */
export function findClash(
  bookings: IFleetBooking[],
  request: SlotRequest,
  ignoreId?: string,
): IFleetBooking | undefined {
  const timed = request.type === FleetBookingType.TIME_SLOT;
  if (timed && (!request.startTime || !request.endTime || request.endTime <= request.startTime)) {
    // Incomplete slot: only a full-day booking definitely blocks it.
    return bookings.find(
      (b) =>
        b.id !== ignoreId &&
        FLEET_BLOCKING_STATUSES.includes(b.status) &&
        b.type === FleetBookingType.FULL_DAY,
    );
  }
  return bookings.find((b) => {
    if (b.id === ignoreId || !FLEET_BLOCKING_STATUSES.includes(b.status)) return false;
    if (!timed || b.type === FleetBookingType.FULL_DAY) return true;
    // HH:mm strings compare correctly as text.
    return request.startTime! < b.endTime! && b.startTime! < request.endTime!;
  });
}

/** Segmented Today / Tomorrow picker. */
export function DayToggle({
  value,
  onChange,
  extra,
}: {
  value: string | undefined;
  onChange: (date: string | undefined) => void;
  /** Extra option, e.g. "All dates" (value undefined). */
  extra?: string;
}) {
  const days = useFleetDays();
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
      {sub && <span className={active ? 'text-xs text-ink-300' : 'text-xs text-ink-400'}>{sub}</span>}
    </button>
  );
  return (
    <div className="inline-flex gap-1 rounded-2xl border border-ink-100 bg-white p-1 shadow-card">
      {days.map((d) => option(d.value, value === d.value, d.label, d.sub, () => onChange(d.value)))}
      {extra && option('all', value === undefined, extra, null, () => onChange(undefined))}
    </div>
  );
}
