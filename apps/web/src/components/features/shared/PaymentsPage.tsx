import { PaymentStatus, type IPayment } from '@taxi/shared';
import { Banknote, ReceiptText, Wallet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { PaymentStatusBadge } from '@/components/common/StatusBadge';
import {
  Button,
  Card,
  DataTable,
  FilterChips,
  PageHeader,
  Pagination,
  StatCard,
  type Column,
} from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useDriverStats } from '@/hooks/service-hooks/useDriverService';
import { useListParams } from '@/hooks/useListParams';
import { useMyPayments, useUpdatePaymentStatus } from '@/hooks/service-hooks/usePaymentService';
import { formatDate, formatMoney, humanize, shortAddress } from '@/lib/utils';

const STATUS_OPTIONS = Object.values(PaymentStatus).map((s) => ({ value: s, label: humanize(s) }));

function DriverEarningsSummary() {
  const { data } = useDriverStats();
  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-3">
      <StatCard label="Earned today" value={formatMoney(data?.earningsToday)} icon={<Wallet className="h-5 w-5" />} tone="brand" hint={`${data?.ridesToday ?? 0} rides today`} />
      <StatCard label="Total earnings" value={formatMoney(data?.totalEarnings)} icon={<ReceiptText className="h-5 w-5" />} tone="green" hint={`${data?.totalRides ?? 0} completed rides`} />
      <StatCard label="Cash to confirm" value={formatMoney(data?.pendingCashCollection)} icon={<Banknote className="h-5 w-5" />} tone="violet" hint="Mark cash as collected below" />
    </div>
  );
}

/** Customer “Payments” and driver “Earnings” — same data source, role-aware columns. */
export function PaymentsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const isDriver = user?.role === 'DRIVER';
  const base = isDriver ? '/driver' : '/customer';
  const { params, filters, setFilter, setPage } = useListParams<{ status?: PaymentStatus }>({});
  const { data, isLoading, error, refetch } = useMyPayments(params);
  const updatePayment = useUpdatePaymentStatus();

  const columns: Column<IPayment>[] = [
    {
      key: 'ride',
      header: 'Ride',
      cell: (p) => (
        <div>
          <p className="font-mono text-xs text-ink-500">{p.booking?.bookingNumber}</p>
          <p className="line-clamp-1 max-w-xs text-sm text-ink-800">
            {p.booking && `${shortAddress(p.booking.pickupAddress)} → ${shortAddress(p.booking.dropoffAddress)}`}
          </p>
        </div>
      ),
    },
    {
      key: 'person',
      header: isDriver ? 'Rider' : 'Driver',
      hideOnMobile: true,
      cell: (p) => (isDriver ? p.booking?.customer.name : p.booking?.driver?.name) ?? '—',
    },
    { key: 'date', header: 'Date', hideOnMobile: true, cell: (p) => formatDate(p.booking?.completedAt ?? p.createdAt) },
    { key: 'method', header: 'Method', hideOnMobile: true, cell: (p) => humanize(p.method) },
    { key: 'amount', header: 'Amount', cell: (p) => <span className="font-semibold text-ink-900">{formatMoney(p.amount)}</span> },
    { key: 'status', header: 'Status', cell: (p) => <PaymentStatusBadge status={p.status} /> },
    ...(isDriver
      ? [
          {
            key: 'action',
            header: '',
            cell: (p: IPayment) =>
              p.status === 'PENDING' ? (
                <Button
                  size="sm"
                  variant="success"
                  loading={updatePayment.isPending && updatePayment.variables?.id === p.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    updatePayment.mutate({ id: p.id, dto: { status: 'PAID' } });
                  }}
                >
                  Cash collected
                </Button>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={isDriver ? 'Earnings' : 'Payments'}
        description={isDriver ? 'Fares from your completed rides.' : 'Receipts for your completed rides. Cash is paid directly to your driver.'}
      />
      {isDriver && <DriverEarningsSummary />}
      <div className="mb-4">
        <FilterChips value={filters.status} onChange={(v) => setFilter('status', v)} options={STATUS_OPTIONS} />
      </div>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(p) => p.id}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          onRowClick={(p) => router.push(`${base}/rides/${p.bookingId}`)}
          empty={{ icon: <ReceiptText className="h-6 w-6" />, title: 'No payments yet', description: 'Payments appear once a ride is completed.' }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>
    </>
  );
}
