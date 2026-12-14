import {
  AVERAGE_CITY_SPEED_KMPH,
  BOOKING_STATUS_TRANSITIONS,
  FLEET_BOOKING_DAYS_AHEAD,
  FLEET_BOOKING_STATUS_TRANSITIONS,
  FLEET_TIMEZONE,
  FLEET_TIMEZONE_OFFSET,
} from './constants';
import { BookingStatus, FleetBookingStatus } from './enums';
import { ICoordinates } from './models/location.model';

const EARTH_RADIUS_KM = 6371;
const toRadians = (deg: number): number => (deg * Math.PI) / 180;

/** Great-circle distance between two coordinates, in kilometres (Haversine formula). */
export function haversineDistanceKm(from: ICoordinates, to: ICoordinates): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);

  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export const roundTo2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

export const estimateDurationMinutes = (distanceKm: number): number =>
  Math.max(1, Math.round((distanceKm / AVERAGE_CITY_SPEED_KMPH) * 60));

export interface FarePricing {
  baseFare: number;
  perKmRate: number;
  minimumFare: number;
}

/** Pure fare formula: max(base + km × rate, minimum). Shared so UI previews match the API. */
export function calculateFare(distanceKm: number, pricing: FarePricing) {
  const distanceFare = roundTo2(distanceKm * pricing.perKmRate);
  const estimatedFare = roundTo2(Math.max(pricing.baseFare + distanceFare, pricing.minimumFare));
  return { distanceFare, estimatedFare };
}

export const canTransitionBooking = (from: BookingStatus, to: BookingStatus): boolean =>
  BOOKING_STATUS_TRANSITIONS[from].includes(to);

export const canTransitionFleetBooking = (
  from: FleetBookingStatus,
  to: FleetBookingStatus,
): boolean => FLEET_BOOKING_STATUS_TRANSITIONS[from].includes(to);

/** Calendar date (YYYY-MM-DD) of an instant in the fleet time zone. */
export function toFleetDate(instant: Date): string {
  // en-CA formats dates as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: FLEET_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/** Wall-clock time (HH:mm, 24h) of an instant in the fleet time zone. */
export function toFleetTime(instant: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: FLEET_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('hour')}:${get('minute')}`;
}

/** Instant for a fleet-local date (YYYY-MM-DD) and wall-clock time (HH:mm). */
export const fleetDateTimeToInstant = (date: string, time: string): Date =>
  new Date(`${date}T${time}:00${FLEET_TIMEZONE_OFFSET}`);

/** Dates a fleet booking may be made for — [today, tomorrow] in the fleet time zone. */
export function getFleetAllowedDates(now: Date = new Date()): string[] {
  const today = toFleetDate(now);
  const dates: string[] = [];
  for (let i = 0; i <= FLEET_BOOKING_DAYS_AHEAD; i += 1) {
    // Noon UTC keeps whole-day arithmetic away from any date boundary.
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}
