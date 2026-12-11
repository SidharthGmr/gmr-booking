'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { RIDE_STATUS_LABELS, type BookingListItemDto } from '@cms/types';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CarTaxiFront } from 'lucide-react';
import Link from 'next/link';
import { bookingStatusTone, formatDateTime, formatKm, formatMoney } from '../format';
import { Badge, Button, Card, CardBody, EmptyState, ErrorState, LoadingState, PageHeader } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

function RideRow({ ride }: { ride: BookingListItemDto }) {
  return (
    <Link
      href={`/customer/rides/${ride.id}`}
      className="flex items-center gap-4 border-b border-ink-100 px-5 py-4 transition last:border-0 hover:bg-ink-50"
    >
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-500">
        <CarTaxiFront className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-900">
          {ride.pickupAddress} <span className="text-ink-400">to</span> {ride.dropAddress}
        </p>
        <p className="mt-0.5 text-xs text-ink-500">
          <span className="font-mono">{ride.bookingNumber}</span> - {formatDateTime(ride.pickupAt)} - {formatKm(ride.estimatedDistanceKm)}
        </p>
      </div>
      <div className="hidden shrink-0 text-right sm:block">
        <p className="font-bold text-ink-900">{formatMoney(ride.totalFare)}</p>
        <p className="text-xs text-ink-500">cash</p>
      </div>
      <Badge tone={bookingStatusTone(ride.status)}>{RIDE_STATUS_LABELS[ride.status] ?? ride.status}</Badge>
      <ArrowRight aria-hidden className="hidden h-4 w-4 shrink-0 text-ink-300 sm:block" />
    </Link>
  );
}

export function MyRidesScreen() {
  const rides = useQuery({
    queryKey: ['my-rides'],
    queryFn: async () => (await unitOfService.RideService.getMine({ pageIndex: 1, pageSize: 50 })).data.data,
  });

  return (
    <>
      <PageHeader title="My rides" description="Every trip you have booked, newest first." />

      <Card>
        {rides.isLoading ? (
          <LoadingState label="Loading your rides" />
        ) : rides.isError ? (
          <ErrorState onRetry={() => void rides.refetch()} />
        ) : (rides.data?.data?.length ?? 0) === 0 ? (
          <EmptyState
            title="No rides yet"
            body="When you book a cab it will appear here, with the fare and the driver who took you."
            action={
              <Link href="/customer">
                <Button>Book a ride</Button>
              </Link>
            }
          />
        ) : (
          <CardBody className="p-0">{rides.data!.data.map((ride) => <RideRow key={ride.id} ride={ride} />)}</CardBody>
        )}
      </Card>
    </>
  );
}
