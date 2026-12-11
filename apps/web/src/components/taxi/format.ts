import { BookingStatusEnum, type BookingStatus } from '@cms/types';
import type { BadgeTone } from './ui';

/**
 * Money, distance and status, formatted the same way on every taxi screen.
 *
 * Fares arrive as numbers the server computed; nothing here re-derives a price. These are
 * display helpers only, which is why they never add, discount or round a total.
 */

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });

export const formatMoney = (value: number | string | null | undefined): string => {
  if (value == null) return '--';
  const amount = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(amount) ? inr.format(amount) : '--';
};

export const formatKm = (value: number | null | undefined): string => (value == null ? '--' : `${value.toFixed(1)} km`);

export const formatMinutes = (value: number | null | undefined): string => {
  if (value == null) return '--';
  if (value < 60) return `${Math.round(value)} min`;
  const hours = Math.floor(value / 60);
  const minutes = Math.round(value % 60);
  return minutes === 0 ? `${hours} hr` : `${hours} hr ${minutes} min`;
};

export const formatDateTime = (value: Date | string | null | undefined): string => {
  if (!value) return '--';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '--';
  return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/** A calendar day on its own: licence expiry, a booking's date, a schedule heading. */
export const formatDate = (value: Date | string | null | undefined): string => {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const formatTime = (value: Date | string | null | undefined): string => {
  if (!value) return '--';
  const date = new Date(value);
  return isNaN(date.getTime()) ? '--' : date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

/** "4 minutes ago", for a rider watching a request that has not been taken yet. */
export const timeAgo = (value: Date | string | null | undefined): string => {
  if (!value) return '';
  const then = new Date(value).getTime();
  if (isNaN(then)) return '';
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

/** Tone for a status badge. The wording itself comes from @cms/types, never from here. */
export const bookingStatusTone = (status: BookingStatus | string | null | undefined): BadgeTone => {
  switch (status) {
    case BookingStatusEnum.Completed:
      return 'green';
    case BookingStatusEnum.Cancelled:
    case BookingStatusEnum.NoShow:
      return 'red';
    case BookingStatusEnum.OnTrip:
      return 'violet';
    case BookingStatusEnum.Arrived:
      return 'amber';
    case BookingStatusEnum.Assigned:
    case BookingStatusEnum.Confirmed:
      return 'blue';
    default:
      return 'neutral';
  }
};

/**
 * The API's message when it wrote one, a plain sentence otherwise.
 *
 * Never the raw error: a network failure or a 500 carries text that means nothing to the
 * person at the counter and can leak internals, so anything from 500 up falls back.
 */
export const messageOf = (error: unknown, fallback: string): string => {
  const response = (error as { response?: { data?: { message?: unknown }; status?: number } })?.response;
  if (response?.status && response.status >= 500) return fallback;
  const message = response?.data?.message;
  return typeof message === 'string' && message.trim().length > 0 ? message : fallback;
};
