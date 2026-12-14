import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  type AvailabilityStatus,
  type BookingStatus,
  type PaymentStatus,
  type UserStatus,
  type VerificationStatus,
} from '@taxi/shared';
import { Badge, type BadgeTone } from '@/components/ui';

const bookingTones: Record<BookingStatus, BadgeTone> = {
  REQUESTED: 'amber',
  ACCEPTED: 'blue',
  ARRIVED: 'violet',
  STARTED: 'brand',
  COMPLETED: 'green',
  CANCELLED: 'red',
};

export const BookingStatusBadge = ({ status }: { status: BookingStatus }) => (
  <Badge tone={bookingTones[status]} dot pulse={ACTIVE_BOOKING_STATUSES.includes(status)}>
    {BOOKING_STATUS_LABELS[status]}
  </Badge>
);

const paymentTones: Record<PaymentStatus, BadgeTone> = {
  PENDING: 'amber',
  PAID: 'green',
  FAILED: 'red',
  REFUNDED: 'violet',
};
const paymentLabels: Record<PaymentStatus, string> = {
  PENDING: 'Awaiting payment',
  PAID: 'Paid',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
};

export const PaymentStatusBadge = ({ status }: { status: PaymentStatus }) => (
  <Badge tone={paymentTones[status]}>{paymentLabels[status]}</Badge>
);

const verificationTones: Record<VerificationStatus, BadgeTone> = {
  PENDING: 'amber',
  VERIFIED: 'green',
  REJECTED: 'red',
};
const verificationLabels: Record<VerificationStatus, string> = {
  PENDING: 'Pending review',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
};

export const VerificationBadge = ({ status }: { status: VerificationStatus }) => (
  <Badge tone={verificationTones[status]}>{verificationLabels[status]}</Badge>
);

const availabilityTones: Record<AvailabilityStatus, BadgeTone> = {
  ONLINE: 'green',
  OFFLINE: 'neutral',
  ON_TRIP: 'brand',
};
const availabilityLabels: Record<AvailabilityStatus, string> = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  ON_TRIP: 'On a trip',
};

export const AvailabilityBadge = ({ status }: { status: AvailabilityStatus | undefined }) => (
  <Badge tone={availabilityTones[status ?? 'OFFLINE']} dot pulse={status === 'ONLINE'}>
    {availabilityLabels[status ?? 'OFFLINE']}
  </Badge>
);

export const UserStatusBadge = ({ status }: { status: UserStatus }) => (
  <Badge tone={status === 'ACTIVE' ? 'green' : 'red'}>{status === 'ACTIVE' ? 'Active' : 'Suspended'}</Badge>
);
