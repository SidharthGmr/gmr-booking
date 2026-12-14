import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { env } from '@/config/env';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const currencyFormatter = new Intl.NumberFormat(env.locale, {
  style: 'currency',
  currency: env.currency,
  maximumFractionDigits: 2,
});

export const formatMoney = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : currencyFormatter.format(value);

export const formatDate = (iso: string | null | undefined, withTime = true) =>
  iso
    ? new Intl.DateTimeFormat(env.locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(withTime && { hour: 'numeric', minute: '2-digit' }),
      }).format(new Date(iso))
    : '—';

export const formatTime = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat(env.locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
    : '—';

export const formatDistance = (km: number) => `${km.toFixed(1)} km`;

export const formatDuration = (minutes: number) =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

export function timeAgo(iso: string): string {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDate(iso, false);
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

/** "ON_TRIP" → "On trip" */
export const humanize = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');

export const shortAddress = (address: string) => address.split(',').slice(0, 2).join(',');
