import { BOOKING_STATUS_LABELS, BookingStatus } from '@taxi/shared';
import { History } from 'lucide-react';
import { RideListItem } from '@/components/booking/RideListItem';
import { Card, EmptyState, ErrorState, FilterChips, PageHeader, Pagination, Skeleton } from '@/components/ui';
import { useDriverBookings } from '@/hooks/service-hooks/useBookingService';
import { useListParams } from '@/hooks/useListParams';

const STATUS_OPTIONS = [BookingStatus.ACCEPTED, BookingStatus.ARRIVED, BookingStatus.STARTED, BookingStatus.COMPLETED, BookingStatus.CANCELLED].map(
  (s) => ({ value: s, label: BOOKING_STATUS_LABELS[s] }),
);

export function DriverRidesPage() {
  const { params, filters, setFilter, setPage } = useListParams<{ status?: BookingStatus }>({});
  const { data, isLoading, error, refetch } = useDriverBookings(params);

  return (
    <>
      <PageHeader title="Ride history" description="Every ride you’ve accepted, newest first." />
      <div className="mb-4">
        <FilterChips value={filters.status} onChange={(v) => setFilter('status', v)} options={STATUS_OPTIONS} />
      </div>
      <Card className="overflow-hidden">
        {error ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-4 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : data?.items.length ? (
          <div className="divide-y divide-ink-100">
            {data.items.map((b) => (
              <RideListItem key={b.id} booking={b} to={`/driver/rides/${b.id}`} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<History className="h-6 w-6" />}
            title="No rides yet"
            description="Rides you accept will show up here with their fare and status."
          />
        )}
        <Pagination meta={data?.meta} onPageChange={setPage} />
      </Card>
    </>
  );
}
