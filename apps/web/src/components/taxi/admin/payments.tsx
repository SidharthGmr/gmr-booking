'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { PAYMENT_STATUS_LABELS, PaymentStatusEnum } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, formatMoney } from '../format';
import { Badge, Button, Card, CardBody, EmptyState, ErrorState, LoadingState, PageHeader, Stat } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

function ConfirmCashButton({ bookingId }: { bookingId: number }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const confirm = useMutation({
    // No amount is sent: the fare on the booking is the figure, and letting the office
    // type one in is how the books come to disagree with what the rider was charged.
    mutationFn: async () => unitOfService.TaxiAdminService.confirmCash(bookingId),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-payment-summary'] });
    },
    // A second confirmation answers 409; that is the database refusing a double entry.
    onError: (err: unknown) => setError(apiMessage(err, 'We could not record that payment.')),
  });

  return (
    <div className="text-right">
      <Button size="sm" variant="success" icon={<Banknote className="h-4 w-4" />} loading={confirm.isPending} onClick={() => confirm.mutate()}>
        Mark collected
      </Button>
      {error ? <p className="mt-1 text-xs text-amber-700">{error}</p> : null}
    </div>
  );
}

export function AdminPaymentsScreen() {
  const summary = useQuery({
    queryKey: ['admin-payment-summary'],
    queryFn: async () => (await unitOfService.TaxiAdminService.getPaymentSummary()).data.data,
  });

  const payments = useQuery({
    queryKey: ['admin-payments'],
    queryFn: async () => (await unitOfService.TaxiAdminService.getPayments({ page: 1, recordPerPage: 100 })).data.data,
  });

  return (
    <>
      <PageHeader title="Payments" description="Cash owed and cash collected, one row per trip." />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Collected" value={formatMoney(summary.data?.totalCollected ?? 0)} hint={`${summary.data?.paidCount ?? 0} settled`} />
        <Stat label="Outstanding" value={formatMoney(summary.data?.totalOutstanding ?? 0)} hint={`${summary.data?.unpaidCount ?? 0} unpaid`} />
        <Stat label="Settled trips" value={summary.data?.paidCount ?? 0} />
        <Stat label="Unpaid trips" value={summary.data?.unpaidCount ?? 0} />
      </div>

      <Card>
        {payments.isLoading ? (
          <LoadingState label="Loading payments" />
        ) : payments.isError ? (
          <ErrorState onRetry={() => void payments.refetch()} />
        ) : (payments.data?.data?.length ?? 0) === 0 ? (
          <EmptyState title="No payments yet" body="A payment row is created with every booking and settled when the cash is in hand." />
        ) : (
          <CardBody className="p-0">
            {(payments.data?.data ?? []).map((payment) => (
              <div key={payment.id} className="flex flex-wrap items-center gap-4 border-b border-ink-100 px-5 py-4 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold text-ink-900">{payment.bookingNumber}</p>
                  <p className="mt-0.5 truncate text-xs text-ink-500">
                    {payment.customerName} - {payment.driverName ?? 'no driver'} - {formatDateTime(payment.pickupAt)}
                  </p>
                </div>
                <p className="shrink-0 font-bold text-ink-900">{formatMoney(payment.amount)}</p>
                <Badge tone={payment.status === PaymentStatusEnum.Paid ? 'green' : payment.status === PaymentStatusEnum.Refunded ? 'violet' : 'amber'}>
                  {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
                </Badge>
                {payment.status !== PaymentStatusEnum.Paid ? <ConfirmCashButton bookingId={payment.bookingId} /> : null}
              </div>
            ))}
          </CardBody>
        )}
      </Card>
    </>
  );
}
