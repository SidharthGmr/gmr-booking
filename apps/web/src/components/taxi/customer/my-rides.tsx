'use client';

import ListPagination from '@/components/common/list-pagination';
import { Card as ShellCard } from '@/components/ui/card';
import config from '@/config';
import { useMyRides } from '@/hooks/service-hooks/useRideService';
import type { BookingFilterParams } from '@cms/types';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { RideRow } from '../ride-row';
import { Button, Card, CardBody, EmptyState, ErrorState, LoadingState, PageHeader } from '../ui';
import MyRidesFilter, { DEFAULT_MY_RIDES_FILTER, type MyRidesFilterValue, type RideWhen, type SortDirection } from './my-rides-filter';

export function MyRidesScreen() {
  const searchParams = useSearchParams();

  // Seeded from the URL so a filtered list can be linked to and survives a reload.
  const [filter, setFilter] = useState<MyRidesFilterValue>(() => ({
    search: searchParams.get('search') ?? DEFAULT_MY_RIDES_FILTER.search,
    status: (searchParams.get('status') as MyRidesFilterValue['status']) ?? DEFAULT_MY_RIDES_FILTER.status,
    when: (searchParams.get('when') as RideWhen) ?? DEFAULT_MY_RIDES_FILTER.when,
    page: +(searchParams.get('page') || 1),
    sortBy: searchParams.get('sortBy') ?? DEFAULT_MY_RIDES_FILTER.sortBy,
    sortDirection: (searchParams.get('sortDirection')?.toUpperCase() as SortDirection) === 'ASC' ? 'ASC' : 'DESC',
  }));

  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const [pageSize, setPageSize] = useState(() => Number(searchParams.get('recordPerPage'))  || config.recordPerPage);

  const params = useMemo<BookingFilterParams>(
    () => ({
      search: filter.search,
      status: filter.status, 
      upcomingOnly: filter.when === 'upcoming' ? true : undefined,
      sortBy: filter.sortBy,
      sortDirection: filter.sortDirection,
      page,
      recordPerPage: pageSize,
    }),
    [filter, page, pageSize]
  );

  const listQuery = useMyRides(params);

  const result = listQuery.data;
  const rides = result?.data ?? [];
  const total = result?.totalRecord ?? 0;

  // Any change to what is being asked for returns to the first page: page 4 of the old
  // result set is a meaningless place to land in the new one.
  const updateFilter = (patch: Partial<MyRidesFilterValue>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const resetFilter = () => {
    setFilter(DEFAULT_MY_RIDES_FILTER);
    setPage(1);
  };

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const isFiltered = filter.search !== '' || filter.status !== null || filter.when !== DEFAULT_MY_RIDES_FILTER.when;

  return (
    <>
      <PageHeader
        title="My rides"
        description={listQuery.isPending ? 'Every trip you have booked' : `${total} ${total === 1 ? 'ride' : 'rides'} on your account`}
      />

      <div className="mb-4 space-y-4">
        <MyRidesFilter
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
              body="Try a different search, status or date."
              action={
                <Button variant="secondary" onClick={resetFilter}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="No rides yet"
              body="When you book a cab it will appear here, with the fare and the driver who took you."
              action={
                <Link href="/customer">
                  <Button>Book a ride</Button>
                </Link>
              }
            />
          )
        ) : (
          <CardBody className={`p-0 ${listQuery.isFetching ? 'opacity-60 transition-opacity' : ''}`}>
            {rides.map((ride) => (
              <RideRow key={ride.id} ride={ride} href={`/customer/rides/${ride.id}`} fareNote="cash" />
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
