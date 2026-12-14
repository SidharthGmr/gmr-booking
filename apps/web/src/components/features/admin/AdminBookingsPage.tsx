import { BOOKING_STATUS_LABELS, BookingStatus, type IBooking } from '@taxi/shared';
import { ClipboardList } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BookingStatusBadge } from '@/components/common/StatusBadge';
import {
  Card,
  DataTable,
  FilterChips,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  type Column,
} from '@/components/ui';
import { useAllBookings } from '@/hooks/service-hooks/useBookingService';
import { useListParams } from '@/hooks/useListParams';
import { formatDate, formatDistance, formatMoney, shortAddress } from '@/lib/utils';

const STATUS_OPTIONS = Object.values(BookingStatus).map((s) => ({ value: s, label: BOOKING_STATUS_LABELS[s] }));

export function AdminBookingsPage() {
  const router = useRouter();
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ status?: BookingStatus; from?: string; to?: string }>({});
  const { data, isLoading, error, refetch } = useAllBookings({
    ...params,
    from: filters.from || undefined,
    to: filters.to || undefined,
  });

  const columns: Column<IBooking>[] = [
    {
      key: 'ref',
      header: 'Booking',
      cell: (b) => (
        <div>
          <p className="font-mono text-xs font-semibold text-ink-900">{b.bookingNumber}</p>
          <p className="text-xs text-ink-500">{formatDate(b.requestedAt)}</p>
        </div>
      ),
    },
    {
      key: 'route',
      header: 'Route',
      cell: (b) => (
        <p className="line-clamp-2 max-w-xs text-sm">
          {shortAddress(b.pickupLocation.address)} → {shortAddress(b.dropoffLocation.address)}
        </p>
      ),
    },
    { key: 'customer', header: 'Customer', hideOnMobile: true, cell: (b) => b.customer.name },
    { key: 'driver', header: 'Driver', hideOnMobile: true, cell: (b) => b.driver?.name ?? <span className="text-ink-400">—</span> },
    {
      key: 'fare',
      header: 'Fare',
      cell: (b) => (
        <div>
          <p className="font-semibold text-ink-900">{formatMoney(b.finalFare ?? b.estimatedFare)}</p>
          <p className="text-xs text-ink-500">{formatDistance(b.distanceKm)}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Status', cell: (b) => <BookingStatusBadge status={b.status} /> },
  ];

  return (
    <>
      <PageHeader title="Bookings" description="Monitor every ride on the platform." actions={<SearchInput value={search} onChange={setSearch} placeholder="Search ref, address, customer" />} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <FilterChips value={filters.status} onChange={(v) => setFilter('status', v)} options={STATUS_OPTIONS} />
        <div className="flex gap-2">
          <Input type="date" aria-label="From date" value={filters.from ?? ''} onChange={(e) => setFilter('from', e.target.value)} className="py-2" />
          <Input type="date" aria-label="To date" value={filters.to ?? ''} onChange={(e) => setFilter('to', e.target.value)} className="py-2" />
        </div>
      </div>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(b) => b.id}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          onRowClick={(b) => router.push(`/admin/bookings/${b.id}`)}
          empty={{ icon: <ClipboardList className="h-6 w-6" />, title: 'No bookings match these filters' }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>
    </>
  );
}
