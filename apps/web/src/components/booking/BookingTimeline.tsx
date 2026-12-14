import { BOOKING_LIFECYCLE, type BookingStatus, type IBooking } from '@taxi/shared';
import { Check, X } from 'lucide-react';
import { cn, formatTime } from '@/lib/utils';

const STEP_LABELS: Record<BookingStatus, string> = {
  REQUESTED: 'Ride requested',
  ACCEPTED: 'Driver assigned',
  ARRIVED: 'Driver arrived',
  STARTED: 'Trip started',
  COMPLETED: 'Trip completed',
  CANCELLED: 'Cancelled',
};

const timestampFor = (booking: IBooking, status: BookingStatus) =>
  ({
    REQUESTED: booking.requestedAt,
    ACCEPTED: booking.acceptedAt,
    ARRIVED: booking.arrivedAt,
    STARTED: booking.startedAt,
    COMPLETED: booking.completedAt,
    CANCELLED: booking.cancelledAt,
  })[status];

export function BookingTimeline({ booking }: { booking: IBooking }) {
  const isCancelled = booking.status === 'CANCELLED';
  const currentIndex = BOOKING_LIFECYCLE.indexOf(booking.status);
  // For cancelled rides, show the steps that actually happened, then the cancellation.
  const steps: BookingStatus[] = isCancelled
    ? [...BOOKING_LIFECYCLE.filter((s) => timestampFor(booking, s)), 'CANCELLED']
    : BOOKING_LIFECYCLE;

  return (
    <ol className="relative space-y-5">
      {steps.map((step, i) => {
        const done = isCancelled ? true : BOOKING_LIFECYCLE.indexOf(step) <= currentIndex;
        const current = !isCancelled && step === booking.status && step !== 'COMPLETED';
        const time = timestampFor(booking, step);
        const isCancelStep = step === 'CANCELLED';
        return (
          <li key={step} className="relative flex gap-3">
            {i < steps.length - 1 && (
              <span
                className={cn(
                  'absolute left-[13px] top-7 h-[calc(100%+4px)] w-0.5',
                  done && !current ? 'bg-ink-900' : 'bg-ink-200',
                )}
              />
            )}
            <span
              className={cn(
                'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2',
                isCancelStep
                  ? 'border-red-500 bg-red-500 text-white'
                  : current
                    ? 'border-brand-400 bg-brand-100'
                    : done
                      ? 'border-ink-900 bg-ink-900 text-white'
                      : 'border-ink-200 bg-white',
              )}
            >
              {isCancelStep ? (
                <X className="h-3.5 w-3.5" />
              ) : current ? (
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand-500" />
              ) : done ? (
                <Check className="h-3.5 w-3.5" />
              ) : null}
            </span>
            <div className="pt-0.5">
              <p className={cn('text-sm font-semibold', done || current ? 'text-ink-900' : 'text-ink-400')}>
                {STEP_LABELS[step]}
              </p>
              {time && <p className="text-xs text-ink-500">{formatTime(time)}</p>}
              {isCancelStep && booking.cancellationReason && (
                <p className="mt-0.5 text-xs text-ink-500">“{booking.cancellationReason}”</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
