'use client';

import ListPagination from '@/components/common/list-pagination';
import { Card as ShellCard } from '@/components/ui/card';
import config from '@/config';
import { useDriverRides } from '@/hooks/service-hooks/useDriverPortalService';
import { BookingStatusEnum, PaymentStatusEnum, type BookingFilterParams } from '@cms/types';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { formatMoney } from '../format';
import { RideRow } from '../ride-row';
import { Button, Card, CardBody, EmptyState, ErrorState, LoadingState, PageHeader, Stat } from '../ui';
import DriverRidesFilter, { DEFAULT_DRIVER_RIDES_FILTER, type DriverRidesFilterValue, type SortDirection } from './rides-filter';

/** The driver's ride history: paged, filtered and sorted by the server. */
export function DriverRidesScreen() {
  const searchParams = useSearchParams();

  const [filter, setFilter] = useState<DriverRidesFilterValue>(() => ({
    search: searchParams.get('search') ?? DEFAULT_DRIVER_RIDES_FILTER.search,
    status: (searchParams.get('status') as DriverRidesFilterValue['status']) ?? DEFAULT_DRIVER_RIDES_FILTER.status,
    sortBy: searchParams.get('sortBy') ?? DEFAULT_DRIVER_RIDES_FILTER.sortBy,
    sortDirection: (searchParams.get('sortDirection')?.toUpperCase() as SortDirection) === 'ASC' ? 'ASC' : 'DESC',
  }));

  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const [pageSize, setPageSize] = useState(() => Number(searchParams.get('recordPerPage')) || config.recordPerPage);

  const params = useMemo<BookingFilterParams>(
    () => ({
      search: filter.search,
      status: filter.status,
      sortBy: filter.sortBy,
      sortDirection: filter.sortDirection,
      page,
      recordPerPage: pageSize,
    }),
    [filter, page, pageSize]
  );

  const listQuery = useDriverRides(params);

  const result = listQuery.data;
  const rides = result?.data ?? [];
  const total = result?.totalRecord ?? 0;

  // Narrowing the list invalidates where you were in it, so every refinement goes back to
  // the first page rather than leaving you on one the new result set may not reach.
  const updateFilter = (patch: Partial<DriverRidesFilterValue>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const resetFilter = () => {
    setFilter(DEFAULT_DRIVER_RIDES_FILTER);
    setPage(1);
  };

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const isFiltered = filter.search !== '' || filter.status !== null;

  return (
    <>
      <PageHeader
        title="Ride history"
        description={listQuery.isPending ? 'Every trip you have taken' : `${total} ${total === 1 ? 'trip' : 'trips'} on your record`}
      />

      <div className="mb-4 space-y-4">
        <DriverRidesFilter
          value={filter}
          onChange={updateFilter}
          onReset={resetFilter}
          total={listQuery.isPending ? undefined : total}
          loading={listQuery.isFetching}
        />
      </div>

      <Card>
        {listQuery.isLoading ? (
          <LoadingState label="Loading your rides" />
        ) : listQuery.isError ? (
          <ErrorState onRetry={() => void listQuery.refetch()} />
        ) : rides.length === 0 ? (
          isFiltered ? (
            <EmptyState
              title="No rides match these filters"
              body="Try a different search or status."
              action={
                <Button variant="secondary" onClick={resetFilter}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <EmptyState title="No rides yet" body="Trips you accept appear here once they are done." />
          )
        ) : (
          <CardBody className={`p-0 ${listQuery.isFetching ? 'opacity-60 transition-opacity' : ''}`}>
            {rides.map((ride) => (
              <RideRow
                key={ride.id}
                ride={ride}
                meta={[ride.customerName]}
                fareNote={ride.paymentStatus === PaymentStatusEnum.Paid ? 'collected' : 'due'}
              />
            ))}
          </CardBody>
        )}
      </Card>

      {total > pageSize && (
        <ShellCard className="mt-4 p-3">
          <ListPagination
            page={page}
            pageSize={pageSize}
            total={total}
            loading={listQuery.isFetching}
            onPageChange={setPage}
            onPageSizeChange={changePageSize}
          />
        </ShellCard>
      )}
    </>
  );
}

/**
 * Earnings.
 *
 * Totalled from the driver's own completed, settled rides rather than from a separate
 * figure: there is one source of truth for what a trip was worth, and inventing a second
 * one is how the two come to disagree. Only cash actually collected is counted - a
 * completed ride whose fare is still owed is not income yet.
 */
export function DriverEarningsScreen() {
  // Deliberately unpaged: these are totals, so the slice has to be wide enough to add up.
  // The copy at the foot of this screen says "the last 100 rides", and this is that number.
  const rides = useDriverRides({ page: 1, recordPerPage: 100 });

  const list = rides.data?.data ?? [];
  const settled = list.filter((ride) => ride.status === BookingStatusEnum.Completed && ride.paymentStatus === PaymentStatusEnum.Paid);
  const owed = list.filter((ride) => ride.status === BookingStatusEnum.Completed && ride.paymentStatus !== PaymentStatusEnum.Paid);

  const total = settled.reduce((sum, ride) => sum + ride.totalFare, 0);
  const outstanding = owed.reduce((sum, ride) => sum + ride.totalFare, 0);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const today = settled.filter((ride) => new Date(ride.pickupAt).getTime() >= startOfToday.getTime());
  const todayTotal = today.reduce((sum, ride) => sum + ride.totalFare, 0);

  return (
    <>
      <PageHeader title="Earnings" description="Cash you have collected, from your own completed trips." />

      {rides.isLoading ? (
        <Card>
          <LoadingState label="Adding up your trips" />
        </Card>
      ) : rides.isError ? (
        <Card>
          <ErrorState onRetry={() => void rides.refetch()} />
        </Card>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Collected today" value={formatMoney(todayTotal)} hint={`${today.length} trip${today.length === 1 ? '' : 's'}`} />
            <Stat label="Collected in all" value={formatMoney(total)} hint={`${settled.length} settled trip${settled.length === 1 ? '' : 's'}`} />
            <Stat label="Still owed" value={formatMoney(outstanding)} hint={`${owed.length} trip${owed.length === 1 ? '' : 's'} unpaid`} />
            <Stat label="Trips taken" value={list.length} hint="Including cancelled" />
          </div>

          <Card>
            <CardBody>
              <p className="text-sm text-ink-600">
                These totals cover the last 100 rides on your record and count only fares you have marked as received in cash. Mark a fare collected
                from your dashboard as soon as the rider pays, so your takings and the office&apos;s books agree.
              </p>
            </CardBody>
          </Card>
        </>
      )}
    </>
  );
}
