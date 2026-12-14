import { BookingStatus, BOOKING_STATUS_LABELS } from '@taxi/shared';
import { History, MapPinned } from 'lucide-react';
import Link from 'next/link';
import { RideListItem } from '@/components/booking/RideListItem';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  FilterChips,
  PageHeader,
  Pagination,
  Skeleton,
} from '@/components/ui';
import { emptyStates } from '@/content/copy';
import { useMyBookings } from '@/hooks/service-hooks/useBookingService';
import { useListParams } from '@/hooks/useListParams';

const STATUS_OPTIONS = Object.values(BookingStatus).map((s) => ({ value: s, label: BOOKING_STATUS_LABELS[s] }));

export function MyRidesPage() {
  const { params, filters, setFilter, setPage } = useListParams<{ status?: BookingStatus }>({});
  const { data, isLoading, error, refetch } = useMyBookings(params);

  return (
    <>
      <PageHeader
        title="My rides"
        description="Your current and past trips, with fares and payment status."
        actions={
          <Link href="/customer">
            <Button icon={<MapPinned className="h-4 w-4" />}>Book a ride</Button>
          </Link>
        }
      />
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
              <RideListItem key={b.id} booking={b} to={`/customer/rides/${b.id}`} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<History className="h-6 w-6" />}
            title={emptyStates.rides.title}
            description={emptyStates.rides.body}
          />
        )}
        <Pagination meta={data?.meta} onPageChange={setPage} />
      </Card>
    </>
  );
}
