'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import {
  BookingStatusEnum,
  CUSTOMER_CANCELLABLE_STATUSES,
  PaymentStatusEnum,
  RIDE_STATUS_LABELS,
  type BookingDto,
} from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CarTaxiFront, Phone, Star } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { bookingStatusTone, formatDateTime, formatKm, formatMoney } from '../format';
import { Badge, Button, Card, CardBody, CardHeader, ErrorState, LoadingState } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

/* ------------------------------------------------------------------ rating */

function StarPicker({ value, onChange }: { value: number; onChange: (rating: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating out of five">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          onClick={() => onChange(star)}
          className="rounded-md p-1 transition hover:bg-ink-100"
        >
          <Star className={star <= value ? 'h-7 w-7 fill-brand-400 text-brand-500' : 'h-7 w-7 text-ink-300'} />
        </button>
      ))}
    </div>
  );
}

function RateTrip({ booking }: { booking: BookingDto }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: async () => unitOfService.RideService.review({ bookingId: booking.id, rating, comment: comment.trim() || null }),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['ride', booking.id] });
      void queryClient.invalidateQueries({ queryKey: ['my-rides'] });
    },
    onError: (err: unknown) => setError(apiMessage(err, 'We could not save your rating.')),
  });

  return (
    <Card>
      <CardHeader title="How was the trip?" description="Your rating is shown on the driver's profile." />
      <CardBody className="space-y-4">
        <StarPicker value={rating} onChange={setRating} />
        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="Anything you would like to add? (optional)"
          className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm text-ink-900 outline-none placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
        />
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <Button disabled={rating === 0} loading={submit.isPending} onClick={() => submit.mutate()}>
          Submit rating
        </Button>
      </CardBody>
    </Card>
  );
}

/* ------------------------------------------------------------------ screen */

export function RideDetailScreen({ bookingId }: { bookingId: string }) {
  const queryClient = useQueryClient();
  const [cancelError, setCancelError] = useState<string | null>(null);

  const ride = useQuery({
    queryKey: ['ride', Number(bookingId)],
    queryFn: async () => (await unitOfService.RideService.getById(bookingId)).data.data as BookingDto,
  });

  const cancel = useMutation({
    mutationFn: async () => unitOfService.RideService.cancel(bookingId, { cancellationReason: 'Cancelled by the rider' }),
    onSuccess: () => {
      setCancelError(null);
      void queryClient.invalidateQueries({ queryKey: ['ride', Number(bookingId)] });
      void queryClient.invalidateQueries({ queryKey: ['ride-active'] });
      void queryClient.invalidateQueries({ queryKey: ['my-rides'] });
    },
    onError: (error: unknown) => setCancelError(apiMessage(error, 'We could not cancel that ride.')),
  });

  if (ride.isLoading) return <LoadingState label="Loading this ride" />;
  // A ride that is not the caller's answers 404, so "not found" is the right words for both.
  if (ride.isError || !ride.data) return <ErrorState title="Ride not found" body="This ride does not exist, or it is not yours to see." />;

  const booking = ride.data;
  const canCancel = CUSTOMER_CANCELLABLE_STATUSES.includes(booking.status);
  const canRate = booking.status === BookingStatusEnum.Completed && !booking.review;

  return (
    <>
      <Link href="/customer/rides" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-4 w-4" />
        All rides
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">
            <span className="font-mono text-xl">{booking.bookingNumber}</span>
          </h1>
          <p className="mt-1 text-sm text-ink-500">{formatDateTime(booking.pickupAt)}</p>
        </div>
        <Badge tone={bookingStatusTone(booking.status)}>{RIDE_STATUS_LABELS[booking.status] ?? booking.status}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Route" />
            <CardBody className="space-y-3">
              <p className="flex gap-3 text-sm">
                <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-900 text-[10px] font-bold text-white">
                  A
                </span>
                <span className="text-ink-700">{booking.pickupAddress}</span>
              </p>
              <p className="flex gap-3 text-sm">
                <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-400 text-[10px] font-bold text-ink-900">
                  B
                </span>
                <span className="text-ink-700">{booking.dropAddress ?? 'Destination not recorded'}</span>
              </p>
              <div className="flex gap-6 border-t border-ink-100 pt-3 text-sm">
                <span className="text-ink-500">
                  Distance <span className="font-medium text-ink-900">{formatKm(booking.actualDistanceKm ?? booking.estimatedDistanceKm)}</span>
                </span>
                <span className="text-ink-500">
                  Passengers <span className="font-medium text-ink-900">{booking.passengerCount}</span>
                </span>
              </div>
            </CardBody>
          </Card>

          {booking.driver ? (
            <Card>
              <CardHeader title="Your driver" />
              <CardBody>
                <div className="flex items-center gap-4">
                  <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-400 text-ink-900">
                    <CarTaxiFront className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink-900">{booking.driver.name}</p>
                    <p className="truncate text-sm text-ink-500">
                      {booking.vehicle ? `${booking.vehicle.registrationNumber}${booking.vehicle.make ? ` - ${booking.vehicle.make}` : ''}` : 'Cab not recorded'}
                    </p>
                  </div>
                  {/* Only while the ride is live: a driver's number is for the trip, not forever. */}
                  {booking.driver.phone && booking.status !== BookingStatusEnum.Completed && booking.status !== BookingStatusEnum.Cancelled ? (
                    <a
                      href={`tel:${booking.driver.phone}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-white hover:bg-ink-800"
                      aria-label={`Call ${booking.driver.name}`}
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  ) : null}
                </div>
              </CardBody>
            </Card>
          ) : null}

          {canRate ? <RateTrip booking={booking} /> : null}

          {booking.review ? (
            <Card>
              <CardHeader title="Your rating" />
              <CardBody className="space-y-2">
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className={star <= booking.review!.rating ? 'h-5 w-5 fill-brand-400 text-brand-500' : 'h-5 w-5 text-ink-300'} />
                  ))}
                </div>
                {booking.review.comment ? <p className="text-sm text-ink-600">{booking.review.comment}</p> : null}
              </CardBody>
            </Card>
          ) : null}

          {booking.statusHistory.length > 0 ? (
            <Card>
              <CardHeader title="Trip progress" />
              <CardBody>
                <ol className="space-y-3">
                  {booking.statusHistory.map((entry) => (
                    <li key={entry.id} className="flex gap-3 text-sm">
                      <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-400" />
                      <span className="min-w-0">
                        <span className="font-medium text-ink-900">{RIDE_STATUS_LABELS[entry.toStatus] ?? entry.toStatus}</span>
                        <span className="ml-2 text-xs text-ink-500">{formatDateTime(entry.changedAt)}</span>
                        {entry.note ? <span className="block text-xs text-ink-500">{entry.note}</span> : null}
                      </span>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Fare" description="Cash, paid to the driver." />
            <CardBody className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-500">Base fare</span>
                <span className="font-medium text-ink-900">{formatMoney(booking.baseFare)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">Distance</span>
                <span className="font-medium text-ink-900">{formatMoney(booking.distanceFare)}</span>
              </div>
              {booking.nightSurcharge > 0 ? (
                <div className="flex justify-between">
                  <span className="text-ink-500">Night surcharge</span>
                  <span className="font-medium text-ink-900">{formatMoney(booking.nightSurcharge)}</span>
                </div>
              ) : null}
              {booking.taxAmount > 0 ? (
                <div className="flex justify-between">
                  <span className="text-ink-500">Tax</span>
                  <span className="font-medium text-ink-900">{formatMoney(booking.taxAmount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-ink-100 pt-2 font-bold text-ink-900">
                <span>Total</span>
                <span>{formatMoney(booking.totalFare)}</span>
              </div>
              <div className="pt-1">
                <Badge tone={booking.paymentStatus === PaymentStatusEnum.Paid ? 'green' : 'amber'}>
                  {booking.paymentStatus === PaymentStatusEnum.Paid ? 'Paid in cash' : 'Payable at the end of the trip'}
                </Badge>
              </div>
            </CardBody>
          </Card>

          {cancelError ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {cancelError}
            </p>
          ) : null}

          {canCancel ? (
            <Button
              variant="secondary"
              fullWidth
              className="text-red-600 hover:bg-red-50"
              loading={cancel.isPending}
              onClick={() => cancel.mutate()}
            >
              Cancel this ride
            </Button>
          ) : null}

          {booking.cancellationReason ? (
            <Card>
              <CardBody>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Why it was cancelled</p>
                <p className="mt-1 text-sm text-ink-700">{booking.cancellationReason}</p>
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
