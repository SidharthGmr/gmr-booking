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

export function DriverReviewsScreen() {
  const profile = useQuery({
    queryKey: ['driver-profile'],
    queryFn: async () => (await unitOfService.DriverPortalService.getProfile()).data.data,
  });

  const reviews = useQuery({
    queryKey: ['driver-reviews'],
    queryFn: async () => (await unitOfService.DriverPortalService.getReviews()).data.data,
  });

  return (
    <>
      <PageHeader title="Ratings" description="What your riders said about the trip." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat
          label="Average"
          value={profile.data?.averageRating != null ? profile.data.averageRating.toFixed(1) : 'Not rated'}
          hint="Out of 5"
          icon={<Star className="h-4 w-4" />}
        />
        <Stat label="Ratings" value={profile.data?.reviewCount ?? 0} />
        <Stat label="Trips" value={profile.data?.completedTrips ?? 0} />
      </div>

      <Card>
        {reviews.isLoading ? (
          <LoadingState label="Loading your ratings" />
        ) : reviews.isError ? (
          <ErrorState onRetry={() => void reviews.refetch()} />
        ) : (reviews.data?.data?.length ?? 0) === 0 ? (
          <EmptyState title="No ratings yet" body="Riders can rate a trip once it is finished and paid for." />
        ) : (
          <CardBody className="p-0">
            {(reviews.data?.data ?? []).map((review) => (
              <div key={review.id} className="border-b border-ink-100 px-5 py-4 last:border-0">
                <div className="flex items-center justify-between gap-3">
                  <Stars rating={review.rating} />
                  <span className="text-xs text-ink-500">{formatDateTime(review.createdAt)}</span>
                </div>
                {review.comment ? <p className="mt-2 text-sm text-ink-700">{review.comment}</p> : null}
                <p className="mt-1 font-mono text-xs text-ink-400">{review.bookingNumber}</p>
              </div>
            ))}
          </CardBody>
        )}
      </Card>
    </>
  );
}
