'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { formatDateTime } from '../format';
import { Card, CardBody, EmptyState, ErrorState, LoadingState, PageHeader, Stat } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} aria-hidden className={star <= rating ? 'h-4 w-4 fill-brand-400 text-brand-500' : 'h-4 w-4 text-ink-300'} />
      ))}
    </div>
  );
}

export function AdminReviewsScreen() {
  const reviews = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: async () => (await unitOfService.TaxiAdminService.getReviews({ page: 1, recordPerPage: 100 })).data.data,
  });

  const rows = reviews.data?.data ?? [];
  const unhappy = rows.filter((review) => review.rating <= 2);
  // Averaged over what is on this page, and labelled as such rather than presented as the
  // lifetime figure - a driver's own average comes from their record, not from this list.
  const average = rows.length > 0 ? rows.reduce((sum, review) => sum + review.rating, 0) / rows.length : null;

  return (
    <>
      <PageHeader title="Ratings and feedback" description="What riders said, newest first." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Ratings shown" value={rows.length} hint="Most recent 100" />
        <Stat label="Average of these" value={average != null ? average.toFixed(2) : '--'} icon={<Star className="h-4 w-4" />} />
        <Stat label="Two stars or fewer" value={unhappy.length} hint="Worth a call" />
      </div>

      <Card>
        {reviews.isLoading ? (
          <LoadingState label="Loading ratings" />
        ) : reviews.isError ? (
          <ErrorState onRetry={() => void reviews.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title="No ratings yet" body="Riders can rate a trip once it is finished." />
        ) : (
          <CardBody className="p-0">
            {rows.map((review) => (
              <div key={review.id} className="border-b border-ink-100 px-5 py-4 last:border-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Stars rating={review.rating} />
                    <span className="text-sm font-semibold text-ink-900">{review.driverName ?? 'Driver not recorded'}</span>
                  </div>
                  <span className="text-xs text-ink-500">{formatDateTime(review.createdAt)}</span>
                </div>
                {review.comment ? <p className="mt-2 text-sm text-ink-700">{review.comment}</p> : null}
                <p className="mt-1 font-mono text-xs text-ink-400">
                  {review.bookingNumber} - {review.customerName ?? 'rider'}
                </p>
              </div>
            ))}
          </CardBody>
        )}
      </Card>
    </>
  );
}
