import { PaymentStatus, type IPayment } from '@taxi/shared';
import { ReceiptText } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { PaymentStatusBadge } from '@/components/common/StatusBadge';
import {
  Card,
  DataTable,
  FilterChips,
  PageHeader,
  Pagination,
  SearchInput,
  type Column,
} from '@/components/ui';
import { useListParams } from '@/hooks/useListParams';
import { usePayments, useUpdatePaymentStatus } from '@/hooks/service-hooks/usePaymentService';
import { formatDate, formatMoney, humanize } from '@/lib/utils';

export function AdminPaymentsPage() {
  const router = useRouter();
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ status?: PaymentStatus }>({});
  const { data, isLoading, error, refetch } = usePayments(params);
  const update = useUpdatePaymentStatus();

  const columns: Column<IPayment>[] = [
    {
      key: 'booking',
      header: 'Booking',
      cell: (p) => (
        <div>
          <p className="font-mono text-xs font-semibold text-ink-900">{p.booking?.bookingNumber}</p>
          <p className="text-xs text-ink-500">{formatDate(p.createdAt)}</p>
        </div>
      ),
    },
    { key: 'customer', header: 'Customer', hideOnMobile: true, cell: (p) => p.booking?.customer.name },
    { key: 'driver', header: 'Driver', hideOnMobile: true, cell: (p) => p.booking?.driver?.name ?? '—' },
    { key: 'method', header: 'Method', hideOnMobile: true, cell: (p) => humanize(p.method) },
    { key: 'amount', header: 'Amount', cell: (p) => <span className="font-semibold text-ink-900">{formatMoney(p.amount)}</span> },
    { key: 'status', header: 'Status', cell: (p) => <PaymentStatusBadge status={p.status} /> },
    {
      key: 'update',
      header: 'Update',
      cell: (p) => (
        <select
          className="field w-36 py-1.5 text-xs"
          value={p.status}
          aria-label="Update payment status"
          disabled={update.isPending && update.variables?.id === p.id}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => update.mutate({ id: p.id, dto: { status: e.target.value as PaymentStatus } })}
        >
          {Object.values(PaymentStatus).map((s) => (
            <option key={s} value={s}>
              {humanize(s)}
            </option>
          ))}
        </select>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Payments" description="Cash payments recorded for completed rides." actions={<SearchInput value={search} onChange={setSearch} placeholder="Search ref or customer" />} />
      <div className="mb-4">
        <FilterChips value={filters.status} onChange={(v) => setFilter('status', v)} options={Object.values(PaymentStatus).map((s) => ({ value: s, label: humanize(s) }))} />
      </div>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(p) => p.id}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          onRowClick={(p) => router.push(`/admin/bookings/${p.bookingId}`)}
          empty={{ icon: <ReceiptText className="h-6 w-6" />, title: 'No payments found' }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>
    </>
  );
}
