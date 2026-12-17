'use client';

import ListPagination from '@/components/common/list-pagination';
import { CustomDataTable } from '@/components/Table/data-table';
import { Card as ShellCard } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import config from '@/config';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useCustomDataTable } from '@/hooks/use-custom-table';
import { cn } from '@/lib/utils';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import type { PaymentFilterParams } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { formatMoney } from '../../format';
import { Card, PageHeader, Stat } from '../../ui';
import { usePaymentColumns } from './columns';
import PaymentsFilter, { DEFAULT_PAYMENTS_FILTER, type PaymentsFilterValue, type SortDirection } from './filter';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

export function AdminPaymentsScreen() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  // Seeded from the URL so a filtered ledger can be linked to and survives a reload.
  const [filter, setFilter] = useState<PaymentsFilterValue>(() => ({
    search: searchParams.get('search') ?? DEFAULT_PAYMENTS_FILTER.search,
    status: (searchParams.get('status') as PaymentsFilterValue['status']) ?? DEFAULT_PAYMENTS_FILTER.status,
    paymentMethod: (searchParams.get('paymentMethod') as PaymentsFilterValue['paymentMethod']) ?? DEFAULT_PAYMENTS_FILTER.paymentMethod,
    sortBy: searchParams.get('sortBy') ?? DEFAULT_PAYMENTS_FILTER.sortBy,
    sortDirection: (searchParams.get('sortDirection')?.toUpperCase() as SortDirection) === 'ASC' ? 'ASC' : 'DESC',
  }));

  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const [pageSize, setPageSize] = useState(() => Number(searchParams.get('recordPerPage')) || config.recordPerPage);

  /**
   * What is being filtered, without the paging.
   *
   * The summary endpoint takes the same filters as the list, so the totals above the table
   * describe the rows under it. Keeping the paging out means moving to page 2 does not
   * re-run the summary, which is the same figure either way.
   */
  const criteria = useMemo<PaymentFilterParams>(
    () => ({
      search: filter.search,
      status: filter.status,
      paymentMethod: filter.paymentMethod,
    }),
    [filter.search, filter.status, filter.paymentMethod]
  );

  const params = useMemo<PaymentFilterParams>(
    () => ({ ...criteria, sortBy: filter.sortBy, sortDirection: filter.sortDirection, page, recordPerPage: pageSize }),
    [criteria, filter.sortBy, filter.sortDirection, page, pageSize]
  );

  const summaryQuery = useQuery({
    queryKey: ['admin-payment-summary', criteria],
    queryFn: async () => (await unitOfService.TaxiAdminService.getPaymentSummary(criteria)).data.data,
  });

  const listQuery = useQuery({
    queryKey: ['admin-payments', params],
    queryFn: async () => (await unitOfService.TaxiAdminService.getPayments(params)).data.data,
  });

  const result = listQuery.data;
  const payments = result?.data ?? [];
  const total = result?.totalRecord ?? 0;
  const summary = summaryQuery.data;

  const confirmCash = useMutation({
    // No amount is sent: the fare on the booking is the figure, and letting the office
    // type one in is how the books come to disagree with what the rider was charged.
    mutationFn: async (bookingId: number) => unitOfService.TaxiAdminService.confirmCash(bookingId),
    onSuccess: () => {
      toast({ variant: 'success', title: 'Payment recorded' });
      void queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-payment-summary'] });
    },
    // A second confirmation answers 409; that is the database refusing a double entry.
    onError: (error: unknown) =>
      toast({ variant: 'destructive', title: 'Error', description: <span>{apiMessage(error, 'We could not record that payment.')}</span> }),
  });

  const columns = usePaymentColumns((bookingId) => confirmCash.mutate(bookingId), confirmCash.isPending ? (confirmCash.variables ?? null) : null);

  // Paging and sorting are already applied by the API, so the table is told it is manual
  // and simply renders the page it is given.
  const table = useCustomDataTable({
    columns,
    data: payments,
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.max(1, Math.ceil(total / Math.max(pageSize, 1))),
    pagination: { pageIndex: page - 1, pageSize },
    sorting: [{ id: filter.sortBy, desc: filter.sortDirection === 'DESC' }],
  });

  const updateFilter = (patch: Partial<PaymentsFilterValue>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const resetFilter = () => {
    setFilter(DEFAULT_PAYMENTS_FILTER);
    setPage(1);
  };

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const isFiltered = filter.search !== '' || filter.status !== null || filter.paymentMethod !== null;

  return (
    <>
      <PageHeader
        title="Payments"
        description={listQuery.isPending ? 'Cash owed and cash collected' : `${total} ${total === 1 ? 'payment' : 'payments'}, one row per trip`}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Collected" value={formatMoney(summary?.totalCollected ?? 0)} hint={`${summary?.paidCount ?? 0} settled`} />
        <Stat label="Outstanding" value={formatMoney(summary?.totalOutstanding ?? 0)} hint={`${summary?.unpaidCount ?? 0} unpaid`} />
        <Stat label="Settled trips" value={summary?.paidCount ?? 0} />
        <Stat label="Unpaid trips" value={summary?.unpaidCount ?? 0} />
      </div>

      <div className="mb-4">
        <PaymentsFilter
          value={filter}
          onChange={updateFilter}
          onReset={resetFilter}
          total={listQuery.isPending ? undefined : total}
          loading={listQuery.isFetching}
        />
      </div>

      {listQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load payments</p>
          <p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p>
        </Card>
      ) : (
        <ShellCard className={cn('overflow-hidden p-0 md:p-0', listQuery.isFetching && !listQuery.isPending && 'opacity-60 transition-opacity')}>
          <CustomDataTable
            columns={columns}
            table={table}
            isLoading={listQuery.isPending}
            flush
            emptyMessage={
              <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
                <Banknote className="h-6 w-6 text-muted-foreground/40" />
                <span className="text-sm">
                  {isFiltered ? 'No payments match these filters.' : 'No payments yet - a row is created with every booking.'}
                </span>
              </div>
            }
          />
        </ShellCard>
      )}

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
