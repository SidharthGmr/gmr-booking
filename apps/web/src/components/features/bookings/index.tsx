'use client';
import ConfirmBox from '@/components/common/confirm-box';
import ListPageHeader from '@/components/common/list-page-header';
import ListPagination from '@/components/common/list-pagination';
import { CustomDataTable } from '@/components/Table/data-table';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import config from '@/config';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useDeleteBooking, useGetAllBookings, useGetBookingSummary } from '@/hooks/service-hooks/useBookingService';
import { useCustomDataTable } from '@/hooks/use-custom-table';
import useModalShowHide from '@/hooks/use-modal-show-hide';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { BookingFilterParams, BookingListItemDto, BookingStatus, TripType } from '@cms/types';
import { CalendarCheck, Plus } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useBookingColumns } from './columns';
import BookingFilter, { BookingWhen, DEFAULT_BOOKING_FILTER, BookingFilterValue, SortDirection } from './filter';
import BookingSummaryStrip from './summary-strip';

export default function Bookings() {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const router = useRouter();
  const searchParams = useSearchParams();

  const [filter, setFilter] = useState<BookingFilterValue>(() => ({
    search: searchParams.get('search') ?? DEFAULT_BOOKING_FILTER.search,
    status: (searchParams.get('status') as BookingStatus | null) ?? DEFAULT_BOOKING_FILTER.status,
    tripType: (searchParams.get('tripType') as TripType | null) ?? DEFAULT_BOOKING_FILTER.tripType,
    when: (searchParams.get('when') as BookingWhen) ?? DEFAULT_BOOKING_FILTER.when,
    sortBy: searchParams.get('sortBy') ?? DEFAULT_BOOKING_FILTER.sortBy,
    sortDirection: (searchParams.get('sortDirection')?.toUpperCase() as SortDirection) === 'DESC' ? 'DESC' : 'ASC',
  }));

  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const [pageSize, setPageSize] = useState(() => Number(searchParams.get('recordPerPage')) || config.recordPerPage);

  const params = useMemo<BookingFilterParams>(
    () => ({
      search: filter.search,
      status: filter.status,
      tripType: filter.tripType,
      // The date lens is two booleans server-side; "all" simply sends neither.
      upcomingOnly: filter.when === 'upcoming' ? true : undefined,
      todayOnly: filter.when === 'today' ? true : undefined,
      sortBy: filter.sortBy,
      sortDirection: filter.sortDirection,
      page,
      recordPerPage: pageSize,
    }),
    [filter, page, pageSize]
  );

  const listQuery = useGetAllBookings(params);
  const summaryQuery = useGetBookingSummary();
  const deleteMutation = useDeleteBooking();

  const result = listQuery.data?.data?.data;
  const bookings: BookingListItemDto[] = result?.data ?? [];
  const total = result?.totalRecord ?? 0;
  const summary = summaryQuery.data?.data?.data;

  const { showModal: showDeleteModal, openModal: openDeleteModal, closeModal: closeDeleteModal, uniqueId: deleteId } = useModalShowHide();

  const columns = useBookingColumns(
    (id) => router.push(`/admin/bookings/${id}`),
    (id) => openDeleteModal(id)
  );

  const table = useCustomDataTable({
    columns,
    data: bookings,
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.max(1, Math.ceil(total / Math.max(pageSize, 1))),
    pagination: { pageIndex: page - 1, pageSize },
    sorting: [{ id: filter.sortBy, desc: filter.sortDirection === 'DESC' }],
  });

  const updateFilter = (patch: Partial<BookingFilterValue>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const resetFilter = () => {
    setFilter(DEFAULT_BOOKING_FILTER);
    setPage(1);
  };

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    const response = await deleteMutation.mutateAsync(id);
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Booking deleted' });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
    closeDeleteModal(true);
  };

  const isFiltered = filter.search !== '' || filter.status !== null || filter.tripType !== null;
  const showSkeleton = listQuery.isPending;

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={CalendarCheck}
        title="Bookings"
        description={listQuery.isPending ? 'Advance taxi bookings' : `${total} ${total === 1 ? 'booking' : 'bookings'} in this view`}
        actions={
          <Button type="button" className="h-9 gap-1.5" onClick={() => router.push('/admin/bookings/0')}>
            <Plus className="h-4 w-4" />
            New booking
          </Button>
        }
      />

      <BookingSummaryStrip summary={summary} loading={summaryQuery.isPending} />

      <BookingFilter
        value={filter}
        onChange={updateFilter}
        onReset={resetFilter}
        total={listQuery.isPending ? undefined : total}
        loading={listQuery.isFetching}
      />

      {listQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load bookings</p>
          <p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p>
        </Card>
      ) : (
        <Card className={cn('overflow-hidden p-0 md:p-0', listQuery.isFetching && !showSkeleton && 'opacity-60 transition-opacity')}>
          <CustomDataTable
            columns={columns}
            table={table}
            isLoading={showSkeleton}
            flush
            emptyMessage={
              <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
                <CalendarCheck className="h-6 w-6 text-muted-foreground/40" />
                <span className="text-sm">
                  {isFiltered
                    ? 'No bookings match these filters.'
                    : filter.when === 'upcoming'
                      ? 'Nothing coming up — use "New booking" to take one, or switch to All dates.'
                      : 'No bookings yet — use "New booking" to take the first one.'}
                </span>
              </div>
            }
          />
        </Card>
      )}

      {total > pageSize && (
        <Card size="sm">
          <ListPagination
            page={page}
            pageSize={pageSize}
            total={total}
            loading={listQuery.isFetching}
            onPageChange={setPage}
            onPageSizeChange={changePageSize}
          />
        </Card>
      )}

      {showDeleteModal && deleteId && (
        <ConfirmBox
          isOpen={showDeleteModal}
          onClose={() => closeDeleteModal(false)}
          onSubmit={() => handleDelete(+deleteId)}
          heading="Delete booking"
          loading={deleteMutation.isPending}
          bodyText="Delete this booking? It disappears from the dispatch list straight away. Cancelling it instead keeps the record and the reason."
        />
      )}
    </div>
  );
}
