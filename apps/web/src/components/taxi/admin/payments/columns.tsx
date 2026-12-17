'use client';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { PAYMENT_MODE_LABELS, PAYMENT_STATUS_LABELS, PaymentListItemDto, PaymentStatusEnum } from '@cms/types';
import { ColumnDef } from '@tanstack/react-table';
import { Banknote } from 'lucide-react';
import { useMemo } from 'react';
import { formatMoney } from '../../format';

const HEADER = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

/** Date over time, the way a ledger reads. */
const splitMoment = (value: Date | string) => {
  const date = new Date(value);
  return {
    date: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    time: date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
};

/**
 * Table layout for the payments ledger. Sorting is driven by the toolbar's Sort control,
 * so every column sets `enableSorting: false` - the server has already ordered the page,
 * and letting the table re-sort it would shuffle rows within the page only, which looks
 * like sorting but is not.
 */
export const usePaymentColumns = (confirmCash: (bookingId: number) => void, confirmingBookingId: number | null) =>
  useMemo<ColumnDef<PaymentListItemDto>[]>(
    () => [
      {
        id: 'bookingNumber',
        accessorKey: 'bookingNumber',
        enableSorting: false,
        header: () => <span className={HEADER}>Booking</span>,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold" title={row.original.bookingNumber}>
              {row.original.bookingNumber}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{row.original.customerName}</p>
          </div>
        ),
        meta: { thClassName: 'pl-4', tdClassName: 'pl-4' },
      },
      {
        id: 'customerPhone',
        accessorKey: 'customerPhone',
        enableSorting: false,
        header: () => <span className={HEADER}>Phone</span>,
        cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.original.customerPhone}</span>,
      },
      {
        id: 'driverName',
        accessorKey: 'driverName',
        enableSorting: false,
        header: () => <span className={HEADER}>Driver</span>,
        cell: ({ row }) => (
          <span className={row.original.driverName ? 'text-sm' : 'text-sm text-muted-foreground'}>{row.original.driverName ?? 'Not assigned'}</span>
        ),
      },
      {
        id: 'pickupAt',
        accessorKey: 'pickupAt',
        enableSorting: false,
        header: () => <span className={HEADER}>Pickup</span>,
        cell: ({ row }) => {
          const { date, time } = splitMoment(row.original.pickupAt);
          return (
            <div className="min-w-0">
              <p className="text-sm font-semibold">{date}</p>
              <p className="text-[11px] text-muted-foreground">{time}</p>
            </div>
          );
        },
      },
      {
        id: 'amount',
        accessorKey: 'amount',
        enableSorting: false,
        header: () => <span className={`${HEADER} block text-right`}>Amount</span>,
        cell: ({ row }) => <p className="text-right text-sm font-bold tabular-nums">{formatMoney(row.original.amount)}</p>,
        meta: { thClassName: 'text-right', tdClassName: 'text-right' },
      },
      {
        id: 'paymentMethod',
        accessorKey: 'paymentMethod',
        enableSorting: false,
        header: () => <span className={HEADER}>Method</span>,
        cell: ({ row }) => <span className="text-sm">{PAYMENT_MODE_LABELS[row.original.paymentMethod] ?? row.original.paymentMethod}</span>,
      },
      {
        id: 'status',
        accessorKey: 'status',
        enableSorting: false,
        header: () => <span className={HEADER}>Status</span>,
        cell: ({ row }) => {
          const payment = row.original;
          const collected = payment.collectedAt ? splitMoment(payment.collectedAt) : null;
          return (
            <div className="min-w-0 space-y-0.5">
              <StatusBadge status={payment.status} label={PAYMENT_STATUS_LABELS[payment.status] ?? payment.status} />
              {/* When the cash landed, next to the fact that it did. */}
              {collected ? <p className="text-[11px] text-muted-foreground">{`${collected.date}, ${collected.time}`}</p> : null}
            </div>
          );
        },
      },
      {
        id: 'actions',
        enableSorting: false,
        header: () => <span className={`${HEADER} block text-right`}>Action</span>,
        cell: ({ row }) => {
          const payment = row.original;
          // A settled payment has no action: re-confirming one answers 409 from the API,
          // which is the database refusing a double entry rather than a button to offer.
          if (payment.status === PaymentStatusEnum.Paid) return <span className="block text-right text-xs text-muted-foreground">Settled</span>;

          return (
            <div className="text-right">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 gap-1.5"
                disabled={confirmingBookingId !== null}
                onClick={() => confirmCash(payment.bookingId)}
              >
                <Banknote className="h-3.5 w-3.5" />
                {confirmingBookingId === payment.bookingId ? 'Saving…' : 'Mark collected'}
              </Button>
            </div>
          );
        },
        meta: { thClassName: 'pr-4 text-right', tdClassName: 'pr-4 text-right' },
      },
    ],
    [confirmCash, confirmingBookingId]
  );
