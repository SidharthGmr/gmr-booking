'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { BookingStatusEnum, PaymentStatusEnum, RIDE_STATUS_LABELS } from '@cms/types';
import { useQuery } from '@tanstack/react-query';
import { CarTaxiFront } from 'lucide-react';
import { bookingStatusTone, formatDateTime, formatMoney } from '../format';
import { Badge, Card, CardBody, EmptyState, ErrorState, LoadingState, PageHeader, Stat } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const useDriverRides = () =>
  useQuery({
    queryKey: ['driver-rides'],
    queryFn: async () => (await unitOfService.DriverPortalService.getRides({ page: 1, recordPerPage: 100 })).data.data,
  });

export function DriverRidesScreen() {
  const rides = useDriverRides();

  return (
    <>
      <PageHeader title="Ride history" description="Every trip you have taken." />

      <Card>
        {rides.isLoading ? (
          <LoadingState label="Loading your rides" />
        ) : rides.isError ? (
          <ErrorState onRetry={() => void rides.refetch()} />
        ) : (rides.data?.data?.length ?? 0) === 0 ? (
          <EmptyState title="No rides yet" body="Trips you accept appear here once they are done." />
        ) : (
          <CardBody className="p-0">
            {(rides.data?.data ?? []).map((ride) => (
              <div key={ride.id} className="flex items-center gap-4 border-b border-ink-100 px-5 py-4 last:border-0">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-500">
                  <CarTaxiFront className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-900">
                    {ride.pickupAddress} <span className="text-ink-400">to</span> {ride.dropAddress ?? 'destination not set'}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    <span className="font-mono">{ride.bookingNumber}</span> - {formatDateTime(ride.pickupAt)} - {ride.customerName}
                  </p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <p className="font-bold text-ink-900">{formatMoney(ride.totalFare)}</p>
                  <p className="text-xs text-ink-500">{ride.paymentStatus === PaymentStatusEnum.Paid ? 'collected' : 'due'}</p>
                </div>
                <Badge tone={bookingStatusTone(ride.status)}>{RIDE_STATUS_LABELS[ride.status] ?? ride.status}</Badge>
              </div>
            ))}
          </CardBody>
        )}
      </Card>
    </>
  );
}

/**
 * Earnings.
 *
 * Totalled from the driver's own completed, settled rides rather than from a separate
 * figure: there is one source of truth for what a trip was worth, and inventing a second
 * one is how the two come to disagree. Only cash actually collected is counted - a
 * completed ride whose fare is still owed is not income yet.
 */
export function DriverEarningsScreen() {
  const rides = useDriverRides();

  const list = rides.data?.data ?? [];
  const settled = list.filter((ride) => ride.status === BookingStatusEnum.Completed && ride.paymentStatus === PaymentStatusEnum.Paid);
  const owed = list.filter((ride) => ride.status === BookingStatusEnum.Completed && ride.paymentStatus !== PaymentStatusEnum.Paid);

  const total = settled.reduce((sum, ride) => sum + ride.totalFare, 0);
  const outstanding = owed.reduce((sum, ride) => sum + ride.totalFare, 0);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const today = settled.filter((ride) => new Date(ride.pickupAt).getTime() >= startOfToday.getTime());
  const todayTotal = today.reduce((sum, ride) => sum + ride.totalFare, 0);

  return (
    <>
      <PageHeader title="Earnings" description="Cash you have collected, from your own completed trips." />

      {rides.isLoading ? (
        <Card>
          <LoadingState label="Adding up your trips" />
        </Card>
      ) : rides.isError ? (
        <Card>
          <ErrorState onRetry={() => void rides.refetch()} />
        </Card>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Collected today" value={formatMoney(todayTotal)} hint={`${today.length} trip${today.length === 1 ? '' : 's'}`} />
            <Stat label="Collected in all" value={formatMoney(total)} hint={`${settled.length} settled trip${settled.length === 1 ? '' : 's'}`} />
            <Stat label="Still owed" value={formatMoney(outstanding)} hint={`${owed.length} trip${owed.length === 1 ? '' : 's'} unpaid`} />
            <Stat label="Trips taken" value={list.length} hint="Including cancelled" />
          </div>

          <Card>
            <CardBody>
              <p className="text-sm text-ink-600">
                These totals cover the last 100 rides on your record and count only fares you have marked as received in cash. Mark a fare collected from
                your dashboard as soon as the rider pays, so your takings and the office&apos;s books agree.
              </p>
            </CardBody>
          </Card>
        </>
      )}
    </>
  );
}
