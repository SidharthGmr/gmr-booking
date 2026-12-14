import { useState } from 'react';
import { ConfirmDialog, Select } from '@/components/ui';
import { useCancelBooking } from '@/hooks/service-hooks/useBookingService';

const REASONS = [
  'Driver is taking too long',
  'Plans changed',
  'Booked by mistake',
  'Found another ride',
  'Other',
];

export function CancelRideDialog({
  bookingId,
  open,
  onClose,
  reasons = REASONS,
}: {
  bookingId: string;
  open: boolean;
  onClose: () => void;
  reasons?: string[];
}) {
  const [reason, setReason] = useState('');
  const cancel = useCancelBooking();

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title="Cancel this ride?"
      description="Your driver will be released and the ride will be marked as cancelled. This can’t be undone."
      confirmLabel="Yes, cancel ride"
      tone="danger"
      loading={cancel.isPending}
      onConfirm={() =>
        cancel.mutate({ id: bookingId, dto: { reason: reason || undefined } }, { onSuccess: onClose })
      }
    >
      <Select
        label="Reason (optional)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Choose a reason"
        options={reasons.map((r) => ({ value: r, label: r }))}
      />
    </ConfirmDialog>
  );
}
