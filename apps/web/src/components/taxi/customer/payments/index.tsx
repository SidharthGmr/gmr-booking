'use client';

import ListPagination from '@/components/common/list-pagination';
import { Card as ShellCard } from '@/components/ui/card';
import config from '@/config';
import { useMyPayments } from '@/hooks/service-hooks/useRideService';
import { PAYMENT_STATUS_LABELS, PaymentStatusEnum, type PaymentFilterParams } from '@cms/types';
import { ReceiptText } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { formatDateTime, formatMoney } from '../../format';
import { Badge, Button, Card, CardBody, EmptyState, ErrorState, LoadingState, PageHeader } from '../../ui';
import MyPaymentsFilter, { DEFAULT_MY_PAYMENTS_FILTER, type MyPaymentsFilterValue, type SortDirection } from './filter';

export function MyPaymentsScreen() {
  const searchParams = useSearchParams();

  // Seeded from the URL so a filtered list can be linked to and survives a reload.
  const [filter, setFilter] = useState<MyPaymentsFilterValue>(() => ({
    search: searchParams.get('search') ?? DEFAULT_MY_PAYMENTS_FILTER.search,
    status: (searchParams.get('status') as MyPaymentsFilterValue['status']) ?? DEFAULT_MY_PAYMENTS_FILTER.status,
    page: +(searchParams.get('page') || 1),
    sortBy: searchParams.get('sortBy') ?? DEFAULT_MY_PAYMENTS_FILTER.sortBy,
    sortDirection: (searchParams.get('sortDirection')?.toUpperCase() as SortDirection) === 'ASC' ? 'ASC' : 'DESC',
  }));

  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const [pageSize, setPageSize] = useState(() => Number(searchParams.get('recordPerPage')) || config.recordPerPage);

  const params = useMemo<PaymentFilterParams>(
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

  const listQuery = useMyPayments(params);

  const result = listQuery.data;
  const payments = result?.data ?? [];
  const total = result?.totalRecord ?? 0;

  // Narrowing the list invalidates where you were in it, so every refinement goes back to
  // the first page rather than leaving you on one the new result set may not reach.
  const updateFilter = (patch: Partial<MyPaymentsFilterValue>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const resetFilter = () => {
    setFilter(DEFAULT_MY_PAYMENTS_FILTER);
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
        title="Payments"
        description={
          listQuery.isPending ? 'What each trip cost, and whether it is settled' : `${total} ${total === 1 ? 'receipt' : 'receipts'} on your account`
        }
      />

      <div className="mb-4">
        <MyPaymentsFilter
          value={filter}
          onChange={updateFilter}
          onReset={resetFilter}
          total={listQuery.isPending ? undefined : total}
          loading={listQuery.isFetching}
        />
      </div>

      <Card>
        {listQuery.isLoading ? (
          <LoadingState label="Loading your receipts" />
        ) : listQuery.isError ? (
          <ErrorState onRetry={() => void listQuery.refetch()} />
        ) : payments.length === 0 ? (
          isFiltered ? (
            <EmptyState
              title="No receipts match these filters"
              body="Try a different search or status."
              action={
                <Button variant="secondary" onClick={resetFilter}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <EmptyState title="Nothing to show yet" body="Your fares appear here once you have taken a trip." />
          )
        ) : (
          <CardBody className={`p-0 ${listQuery.isFetching ? 'opacity-60 transition-opacity' : ''}`}>
            {payments.map((payment) => (
              <div key={payment.id} className="flex items-center gap-4 border-b border-ink-100 px-5 py-4 last:border-0">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-500">
                  <ReceiptText className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-sm font-semibold text-ink-900">{payment.bookingNumber}</p>
                  <p className="mt-0.5 text-xs text-ink-500">{formatDateTime(payment.collectedAt ?? payment.createdAt)}</p>
                </div>
                <p className="shrink-0 font-bold text-ink-900">{formatMoney(payment.amount)}</p>
                <Badge
                  tone={payment.status === PaymentStatusEnum.Paid ? 'green' : payment.status === PaymentStatusEnum.Refunded ? 'violet' : 'amber'}
                >
                  {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
                </Badge>
              </div>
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
