'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { PaymentStatusEnum } from '@cms/types';
import { useQuery } from '@tanstack/react-query';
import { ReceiptText } from 'lucide-react';
import { formatDateTime, formatMoney } from '../format';
import { Badge, Card, CardBody, EmptyState, ErrorState, LoadingState, PageHeader } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

export function MyPaymentsScreen() {
  const payments = useQuery({
    queryKey: ['my-payments'],
    queryFn: async () => (await unitOfService.RideService.getMyPayments({ pageIndex: 1, pageSize: 50 })).data.data,
  });

  return (
    <>
      <PageHeader title="Payments" description="What each trip cost, and whether it has been settled." />

      <Card>
        {payments.isLoading ? (
          <LoadingState label="Loading your receipts" />
        ) : payments.isError ? (
          <ErrorState onRetry={() => void payments.refetch()} />
        ) : (payments.data?.data?.length ?? 0) === 0 ? (
          <EmptyState title="Nothing to show yet" body="Your fares appear here once you have taken a trip." />
        ) : (
          <CardBody className="p-0">
            {payments.data!.data.map((payment) => (
              <div key={payment.id} className="flex items-center gap-4 border-b border-ink-100 px-5 py-4 last:border-0">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-500">
                  <ReceiptText className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-900 font-mono">{payment.bookingNumber}</p>
                  <p className="mt-0.5 text-xs text-ink-500">{formatDateTime(payment.paidAt ?? payment.createdAt)}</p>
                </div>
                <p className="shrink-0 font-bold text-ink-900">{formatMoney(payment.amount)}</p>
                <Badge tone={payment.status === PaymentStatusEnum.Paid ? 'green' : payment.status === PaymentStatusEnum.Failed ? 'red' : 'amber'}>
                  {payment.status === PaymentStatusEnum.Paid ? 'Paid' : payment.status === PaymentStatusEnum.Failed ? 'Failed' : 'Due'}
                </Badge>
              </div>
            ))}
          </CardBody>
        )}
      </Card>
    </>
  );
}
