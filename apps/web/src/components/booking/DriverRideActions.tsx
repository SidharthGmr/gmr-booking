import type { DriverRideStatus, IBooking } from '@taxi/shared';
import { Banknote, Flag, MapPin, Navigation } from 'lucide-react';
import { useState } from 'react';
import { Button, ConfirmDialog, Input } from '@/components/ui';
import { useUpdateBookingStatus } from '@/hooks/service-hooks/useBookingService';
import { useUpdatePaymentStatus } from '@/hooks/service-hooks/usePaymentService';
import { formatMoney } from '@/lib/utils';

const NEXT: Partial<Record<IBooking['status'], { status: DriverRideStatus; label: string; icon: typeof MapPin }>> = {
  ACCEPTED: { status: 'ARRIVED', label: "I've arrived at pickup", icon: MapPin },
  ARRIVED: { status: 'STARTED', label: 'Start trip', icon: Navigation },
  STARTED: { status: 'COMPLETED', label: 'Complete trip', icon: Flag },
};

/** The single primary action a driver needs at each stage of the ride. */
export function DriverRideActions({ booking }: { booking: IBooking }) {
  const updateStatus = useUpdateBookingStatus();
  const updatePayment = useUpdatePaymentStatus();
  const [confirmComplete, setConfirmComplete] = useState(false);
  const [otp, setOtp] = useState('');
  const next = NEXT[booking.status];

  const advance = () =>
    next && updateStatus.mutate({ id: booking.id, dto: { status: next.status } }, { onSuccess: () => setConfirmComplete(false) });

  if (booking.status === 'COMPLETED' && booking.payment?.status === 'PENDING') {
    return (
      <Button
        variant="success"
        size="lg"
        fullWidth
        icon={<Banknote className="h-5 w-5" />}
        loading={updatePayment.isPending}
        onClick={() => updatePayment.mutate({ id: booking.payment!.id, dto: { status: 'PAID' } })}
      >
        Cash collected · {formatMoney(booking.payment.amount)}
      </Button>
    );
  }

  if (!next) return null;
  const Icon = next.icon;

  // Starting the trip needs the rider's one-time code — proof of pickup.
  if (next.status === 'STARTED') {
    return (
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (otp.length === 4) updateStatus.mutate({ id: booking.id, dto: { status: 'STARTED', otp } });
        }}
      >
        <Input
          label="Start code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={4}
          placeholder="4-digit code"
          hint="Ask the rider for the code shown in their app."
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
        />
        <Button
          type="submit"
          size="lg"
          fullWidth
          icon={<Icon className="h-5 w-5" />}
          loading={updateStatus.isPending}
          disabled={otp.length !== 4}
        >
          {next.label}
        </Button>
      </form>
    );
  }

  return (
    <>
      <Button
        size="lg"
        variant={next.status === 'COMPLETED' ? 'dark' : 'primary'}
        fullWidth
        icon={<Icon className="h-5 w-5" />}
        loading={updateStatus.isPending}
        onClick={() => (next.status === 'COMPLETED' ? setConfirmComplete(true) : advance())}
      >
        {next.label}
      </Button>
      <ConfirmDialog
        open={confirmComplete}
        onClose={() => setConfirmComplete(false)}
        title="Complete this trip?"
        description={
          <>
            Confirm the rider has reached the drop-off. Collect{' '}
            <strong className="text-ink-900">{formatMoney(booking.estimatedFare)}</strong> in cash.
          </>
        }
        confirmLabel="Complete trip"
        loading={updateStatus.isPending}
        onConfirm={advance}
      />
    </>
  );
}
