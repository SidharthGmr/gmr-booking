import type { IBooking } from '@taxi/shared';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { BookingStatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDistance, formatMoney } from '@/lib/utils';
import { RouteSummary } from './RouteSummary';

export function RideListItem({ booking, to }: { booking: IBooking; to: string }) {
  return (
    <Link
      href={to}
      className="group flex flex-col gap-4 p-4 transition hover:bg-ink-50/70 sm:flex-row sm:items-center sm:p-5"
    >
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <BookingStatusBadge status={booking.status} />
          <span className="text-xs text-ink-500">{formatDate(booking.requestedAt)}</span>
          <span className="font-mono text-xs text-ink-400">{booking.bookingNumber}</span>
        </div>
        <RouteSummary pickup={booking.pickupLocation} dropoff={booking.dropoffLocation} compact />
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <div className="text-left sm:text-right">
          <p className="text-base font-bold text-ink-900">{formatMoney(booking.finalFare ?? booking.estimatedFare)}</p>
          <p className="text-xs text-ink-500">{formatDistance(booking.distanceKm)}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-600" />
      </div>
    </Link>
  );
}
