import { ReviewList } from '@/components/common/ReviewList';
import { Card, ErrorState, FilterChips, PageHeader, Pagination, SearchInput, Skeleton } from '@/components/ui';
import { useListParams } from '@/hooks/useListParams';
import { useReviews } from '@/hooks/service-hooks/useReviewService';

const RATING_OPTIONS = [5, 4, 3, 2, 1].map((r) => ({ value: String(r), label: `${r} stars` }));

export function AdminReviewsPage() {
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ rating?: string }>({});
  const { data, isLoading, error, refetch } = useReviews({ ...params, rating: filters.rating ? Number(filters.rating) : undefined });

  return (
    <>
      <PageHeader title="Ratings & feedback" description="What riders say about drivers." actions={<SearchInput value={search} onChange={setSearch} placeholder="Search feedback, rider, driver" />} />
      <div className="mb-4">
        <FilterChips value={filters.rating} onChange={(v) => setFilter('rating', v)} options={RATING_OPTIONS} />
      </div>
      <Card className="overflow-hidden">
        {error ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-4 p-5">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : (
          <ReviewList reviews={data?.items ?? []} showDriver />
        )}
        <Pagination meta={data?.meta} onPageChange={setPage} />
      </Card>
    </>
  );
}
