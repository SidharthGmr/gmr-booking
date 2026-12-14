import {
  ACTIVE_BOOKING_STATUSES,
  CUSTOMER_CANCELLABLE_STATUSES,
  PaymentStatus,
  type IBooking,
} from '@taxi/shared';
import { ArrowLeft, Ban } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { BookingTimeline } from '@/components/booking/BookingTimeline';
import { CancelRideDialog } from '@/components/booking/CancelRideDialog';
import { DriverRideActions } from '@/components/booking/DriverRideActions';
import { StartOtpCard } from '@/components/booking/StartOtpCard';
import { FareBreakdown } from '@/components/booking/FareBreakdown';
import { CustomerCard, DriverCard } from '@/components/booking/PersonCard';
import { ReviewForm } from '@/components/booking/ReviewForm';
import { RouteMap } from '@/components/booking/RouteMap';
import { RouteSummary } from '@/components/booking/RouteSummary';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  ErrorState,
  PageLoader,
  Select,
  StarRating,
} from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useLiveDriverLocation } from '@/hooks/useLiveDriverLocation';
import { useBooking } from '@/hooks/service-hooks/useBookingService';
import { useUpdatePaymentStatus } from '@/hooks/service-hooks/usePaymentService';
import { cn, formatDate, formatMoney, humanize, timeAgo } from '@/lib/utils';

function PaymentCard({ booking, isAdmin }: { booking: IBooking; isAdmin: boolean }) {
  const updatePayment = useUpdatePaymentStatus();
  const payment = booking.payment;
  return (
    <Card>
      <CardHeader title="Payment" action={payment && <PaymentStatusBadge status={payment.status} />} />
      <CardBody>
        {payment ? (
          <div className="space-y-4">
            <DescriptionList
              items={[
                { label: 'Amount', value: formatMoney(payment.amount) },
                { label: 'Method', value: humanize(payment.method) },
                { label: 'Paid at', value: formatDate(payment.paidAt) },
                ...(payment.transactionRef ? [{ label: 'Reference', value: payment.transactionRef }] : []),
              ]}
            />
            {isAdmin && (
              <Select
                label="Update status"
                value={payment.status}
                disabled={updatePayment.isPending}
                onChange={(e) =>
                  updatePayment.mutate({ id: payment.id, dto: { status: e.target.value as PaymentStatus } })
                }
                options={Object.values(PaymentStatus).map((s) => ({ value: s, label: humanize(s) }))}
              />
            )}
          </div>
        ) : (
          <p className="text-sm text-ink-500">
            {booking.status === 'CANCELLED'
              ? 'No charge — this ride was cancelled.'
              : 'A cash payment is created when the trip is completed.'}
          </p>
        )}
      </CardBody>
    </Card>
  );
}

export function RideDetailsPage() {
  const { id } = useParams<{ id: string }>() ?? {};
  const { user } = useAuth();
  const { data: booking, isLoading, error, refetch } = useBooking(id);
  const [cancelOpen, setCancelOpen] = useState(false);

  // Worth a subscription only while the ride is running and has a driver on it
  // — and never for the driver on that ride: they are the source of the
  // positions, and leaving the room on unmount would cut their own stream.
  const isSourceDriver = !!booking?.driver && booking.driver.userId === user?.id;
  const driverLocation = useLiveDriverLocation(
    booking?.id,
    !!booking?.driverId && !isSourceDriver && ACTIVE_BOOKING_STATUSES.includes(booking.status),
  );

  if (isLoading) return <PageLoader />;
  if (error || !booking) return <ErrorState message={error?.message ?? 'Ride not found'} onRetry={refetch} />;

  const role = user!.role;
  const backTo = role === 'ADMIN' ? '/admin/bookings' : role === 'DRIVER' ? '/driver/rides' : '/customer/rides';
  const isLive = ACTIVE_BOOKING_STATUSES.includes(booking.status);
  const canCancel =
    (role === 'CUSTOMER' && CUSTOMER_CANCELLABLE_STATUSES.includes(booking.status)) ||
    (role === 'ADMIN' && isLive);
  const isAssignedDriver = role === 'DRIVER' && !!booking.driver && booking.driver.userId === user!.id;

  return (
    <>
      <Link href={backTo} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-4 w-4" /> Back to rides
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold tracking-tight text-ink-900">{booking.bookingNumber}</h1>
            <BookingStatusBadge status={booking.status} />
          </div>
          <p className="mt-1 text-sm text-ink-500">Requested {formatDate(booking.requestedAt)}</p>
        </div>
        {canCancel && (
          <Button variant="secondary" icon={<Ban className="h-4 w-4" />} onClick={() => setCancelOpen(true)}>
            Cancel ride
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <RouteMap
            pickup={booking.pickupLocation}
            dropoff={booking.dropoffLocation}
            driver={driverLocation}
            className="h-80"
          />
          {isLive && booking.driver && (
            <p className="-mt-3 flex items-center gap-2 text-xs font-medium text-ink-500">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  driverLocation ? 'animate-pulse bg-emerald-500' : 'bg-ink-300',
                )}
              />
              {driverLocation
                ? `Live — driver's position updated ${timeAgo(driverLocation.at)}`
                : 'Waiting for the driver to share their position…'}
            </p>
          )}
          <Card>
            <CardHeader title="Route" />
            <CardBody>
              <RouteSummary pickup={booking.pickupLocation} dropoff={booking.dropoffLocation} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Trip progress" description={isLive ? 'Updates automatically' : undefined} />
            <CardBody>
              <BookingTimeline booking={booking} />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          {role === 'CUSTOMER' && <StartOtpCard booking={booking} />}
          {isAssignedDriver && (booking.status !== 'COMPLETED' || booking.payment?.status === 'PENDING') && (
            <DriverRideActions booking={booking} />
          )}

          <FareBreakdown
            distanceKm={booking.distanceKm}
            durationMin={booking.estimatedDurationMin}
            baseFare={booking.baseFare}
            perKmRate={booking.perKmRate}
            total={booking.finalFare ?? booking.estimatedFare}
            label={booking.finalFare !== null ? 'Final fare' : 'Estimated fare'}
          />

          {role !== 'CUSTOMER' && (
            <Card>
              <CardHeader title="Rider" />
              <CardBody>
                <CustomerCard customer={booking.customer} />
              </CardBody>
            </Card>
          )}

          {role !== 'DRIVER' && (
            <Card>
              <CardHeader title="Driver" />
              <CardBody>
                {booking.driver ? (
                  <DriverCard driver={booking.driver} vehicle={booking.vehicle} />
                ) : (
                  <p className="text-sm text-ink-500">No driver was assigned to this ride.</p>
                )}
              </CardBody>
            </Card>
          )}

          <PaymentCard booking={booking} isAdmin={role === 'ADMIN'} />

          {booking.status === 'COMPLETED' && booking.driver && (
            <Card>
              <CardHeader title={booking.review ? 'Rating' : 'Rate your driver'} />
              <CardBody>
                {booking.review ? (
                  <div className="space-y-2">
                    <StarRating value={booking.review.rating} />
                    {booking.review.comment && <p className="text-sm text-ink-700">“{booking.review.comment}”</p>}
                    <p className="text-xs text-ink-400">{formatDate(booking.review.createdAt)}</p>
                  </div>
                ) : role === 'CUSTOMER' ? (
                  <ReviewForm bookingId={booking.id} driverName={booking.driver.name} />
                ) : (
                  <p className="text-sm text-ink-500">The rider hasn’t rated this trip yet.</p>
                )}
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      <CancelRideDialog
        bookingId={booking.id}
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        reasons={
          role === 'ADMIN'
            ? ['Requested by rider', 'Requested by driver', 'Safety incident', 'Duplicate booking', 'Other']
            : undefined
        }
      />
    </>
  );
}
