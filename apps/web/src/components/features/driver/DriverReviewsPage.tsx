import { RatingDistribution, ReviewList } from '@/components/common/ReviewList';
import { Card, CardBody, CardHeader, ErrorState, FilterChips, PageHeader, Pagination, Skeleton, StarRating } from '@/components/ui';
import { useListParams } from '@/hooks/useListParams';
import { useMyRatingSummary, useMyReviews } from '@/hooks/service-hooks/useReviewService';

const RATING_OPTIONS = [5, 4, 3, 2, 1].map((r) => ({ value: String(r), label: `${r} stars` }));

export function DriverReviewsPage() {
  const { data: summary } = useMyRatingSummary();
  const { params, filters, setFilter, setPage } = useListParams<{ rating?: string }>({});
  const { data, isLoading, error, refetch } = useMyReviews({
    ...params,
    rating: filters.rating ? Number(filters.rating) : undefined,
  });

  return (
    <>
      <PageHeader title="Ratings & feedback" description="What riders say about their trips with you." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader title="Your rating" />
          <CardBody className="space-y-5">
            <div className="text-center">
              <p className="text-5xl font-extrabold tracking-tight text-ink-900">
                {summary?.totalRatings ? summary.averageRating.toFixed(2) : '—'}
              </p>
              <div className="mt-2 flex justify-center">
                <StarRating value={summary?.averageRating ?? 0} />
              </div>
              <p className="mt-1 text-sm text-ink-500">{summary?.totalRatings ?? 0} ratings</p>
            </div>
            {summary && <RatingDistribution distribution={summary.distribution} />}
          </CardBody>
        </Card>
        <div className="space-y-4 lg:col-span-2">
          <FilterChips value={filters.rating} onChange={(v) => setFilter('rating', v)} options={RATING_OPTIONS} />
          <Card className="overflow-hidden">
            {error ? (
              <ErrorState message={error.message} onRetry={refetch} />
            ) : isLoading ? (
              <div className="space-y-4 p-5">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : (
              <ReviewList reviews={data?.items ?? []} />
            )}
            <Pagination meta={data?.meta} onPageChange={setPage} />
          </Card>
        </div>
      </div>
    </>
  );
}
