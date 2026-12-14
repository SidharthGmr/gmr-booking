import type { IBooking } from '@taxi/shared';
import { KeyRound } from 'lucide-react';

/**
 * The one-time start code the rider shares with the driver.
 * The API only reveals `startOtp` to the ride's customer while the ride is
 * ARRIVED, so this renders nothing for every other viewer or status.
 */
export function StartOtpCard({ booking }: { booking: IBooking }) {
  if (booking.status !== 'ARRIVED' || !booking.startOtp) return null;

  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-center">
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-500">
        <KeyRound className="h-3.5 w-3.5" /> Start code
      </p>
      <p className="mt-1 font-mono text-4xl font-bold tracking-[0.35em] text-ink-900">
        {booking.startOtp}
      </p>
      <p className="mt-1.5 text-xs text-ink-500">
        Share this code with your driver — the trip can only start with it.
      </p>
    </div>
  );
}
