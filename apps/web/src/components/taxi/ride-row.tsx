'use client';

import { cn } from '@/lib/utils';
import { RIDE_STATUS_LABELS, type BookingListItemDto } from '@cms/types';
import { ArrowRight, CarTaxiFront } from 'lucide-react';
import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { bookingStatusTone, formatDateTime, formatMoney } from './format';
import { Badge } from './ui';

 
export interface RideRowProps {
  ride: BookingListItemDto; 
  href?: string; 
  meta?: ReactNode[]; 
  fareNote?: ReactNode;
  className?: string;
}

export function RideRow({ ride, href, meta, fareNote, className }: RideRowProps) {
  // One separator, applied in one place: the two screens used to space these by hand.
  const segments = [
    <span key="number" className="font-mono">
      {ride.bookingNumber}
    </span>,
    formatDateTime(ride.pickupAt),
    ...(meta ?? []),
  ].filter((segment) => segment !== null && segment !== undefined && segment !== false && segment !== '');

  const body = (
    <>
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-500">
        <CarTaxiFront className="h-5 w-5" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-900">
          {ride.pickupAddress} <span className="text-ink-400">to</span> {ride.dropAddress ?? 'destination not set'}
        </p>
        <p className="mt-0.5 text-xs text-ink-500">
          {segments.map((segment, index) => (
            <Fragment key={index}>
              {index > 0 ? ' - ' : null}
              {segment}
            </Fragment>
          ))}
        </p>
      </div>

      {/* Hidden on phones rather than wrapped: the status is what someone scans a list for,
          and the fare is on the trip itself. */}
      <div className="hidden shrink-0 text-right sm:block">
        <p className="font-bold text-ink-900">{formatMoney(ride.totalFare)}</p>
        {fareNote ? <p className="text-xs text-ink-500">{fareNote}</p> : null}
      </div>

      <Badge tone={bookingStatusTone(ride.status)}>{RIDE_STATUS_LABELS[ride.status] ?? ride.status}</Badge>
    </>
  );

  const shell = cn('flex items-center gap-4 border-b border-ink-100 px-5 py-4 last:border-0', href && 'transition hover:bg-ink-50', className);

  if (!href) return <div className={shell}>{body}</div>;

  return (
    <Link href={href} className={shell}>
      {body}
      <ArrowRight aria-hidden className="hidden h-4 w-4 shrink-0 text-ink-300 sm:block" />
    </Link>
  );
}
