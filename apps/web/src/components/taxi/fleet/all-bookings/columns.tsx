'use client';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FleetBookingDto, FleetBookingStatusEnum } from '@cms/types';
import { ColumnDef } from '@tanstack/react-table';
import { Link2, MessageCircle, Pencil, XCircle } from 'lucide-react';
import { useMemo } from 'react';
import { formatMoney } from '../../format';
import { isEditable } from '../booking-form';
import { FleetStatusBadge, TripTypeBadge, formatFleetDate, formatSlot } from '../fleet-ui';

const HEADER = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

export interface FleetRowActions {
  edit: (b: FleetBookingDto) => void;
  copyLink: (b: FleetBookingDto) => void;
  whatsApp: (b: FleetBookingDto) => void;
  cancel: (b: FleetBookingDto) => void;
  /** The row whose link was just copied, so the button can confirm itself. */
  copiedId: number | null;
}

/**
 * The register's table layout.
 *
 * Sorting is off on every column: the API returns newest first and offers no sort key, and
 * a header that looks sortable but reorders only the twenty rows on screen is worse than
 * one that does nothing at all.
 */
export const useFleetBookingColumns = (actions: FleetRowActions) =>
  useMemo<ColumnDef<FleetBookingDto>[]>(
    () => [
      {
        id: 'reference',
        accessorKey: 'reference',
        enableSorting: false,
        header: () => <span className={HEADER}>Booking</span>,
        cell: ({ row }) => {
          const b = row.original;
          return (
            <div className="min-w-0 space-y-1">
              <button
                type="button"
                onClick={() => actions.edit(b)}
                className="text-left font-mono text-xs font-semibold hover:underline"
                title={b.reference}
              >
                {b.reference}
              </button>
              <TripTypeBadge tripType={b.tripType} returnAt={b.returnAt} />
            </div>
          );
        },
        meta: { thClassName: 'pl-4', tdClassName: 'pl-4' },
      },
      {
        id: 'when',
        accessorKey: 'bookingDate',
        enableSorting: false,
        header: () => <span className={HEADER}>When</span>,
        cell: ({ row }) => (
          <div className="min-w-0 whitespace-nowrap">
            <p className="text-sm font-semibold">{formatFleetDate(row.original.bookingDate)}</p>
            <p className="text-[11px] text-muted-foreground">{formatSlot(row.original)}</p>
          </div>
        ),
      },
      {
        id: 'customer',
        accessorKey: 'customerName',
        enableSorting: false,
        header: () => <span className={HEADER}>Customer</span>,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{row.original.customerName}</p>
            <a href={`tel:${row.original.customerPhone}`} className="text-[11px] text-muted-foreground hover:underline">
              {row.original.customerPhone}
            </a>
          </div>
        ),
      },
      {
        id: 'route',
        enableSorting: false,
        header: () => <span className={HEADER}>Route</span>,
        cell: ({ row }) => {
          const b = row.original;
          return (
            // The addresses are long and the column is not: the title attribute carries the
            // whole thing for anyone who needs to read it, rather than wrapping every row.
            <div className="min-w-0 max-w-[14rem]" title={`${b.fromAddress} to ${b.toAddress}`}>
              <p className="truncate text-xs font-medium">{b.fromAddress}</p>
              <p className="truncate text-[11px] text-muted-foreground">to {b.toAddress}</p>
            </div>
          );
        },
      },
      {
        id: 'car',
        enableSorting: false,
        header: () => <span className={HEADER}>Car &amp; driver</span>,
        cell: ({ row }) => (
          <div className="min-w-0 whitespace-nowrap">
            <span className="inline-block rounded border border-ink-300 bg-ink-50 px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-wider text-ink-900">
              {row.original.car.registrationNumber}
            </span>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">{row.original.car.driverName}</p>
          </div>
        ),
      },
      {
        id: 'money',
        accessorKey: 'price',
        enableSorting: false,
        header: () => <span className={cn(HEADER, 'block text-right')}>Fare</span>,
        cell: ({ row }) => {
          const b = row.original;
          return (
            <div className="whitespace-nowrap text-right">
              <p className="text-sm font-semibold">{formatMoney(b.price)}</p>
              {/* Only the unpaid part is worth a second line - a settled booking says so once. */}
              {b.balanceAmount > 0 ? (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">{formatMoney(b.balanceAmount)} due</p>
              ) : (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Paid</p>
              )}
            </div>
          );
        },
      },
      {
        id: 'status',
        accessorKey: 'status',
        enableSorting: false,
        header: () => <span className={HEADER}>Status</span>,
        cell: ({ row }) => <FleetStatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        enableSorting: false,
        header: () => <span className={cn(HEADER, 'block text-right')}>Actions</span>,
        cell: ({ row }) => {
          const b = row.original;
          const open = b.status === FleetBookingStatusEnum.Confirmed || b.status === FleetBookingStatusEnum.OnTrip;
          return (
            <div className="flex items-center justify-end gap-0.5">
              {open && (
                <>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    title={actions.copiedId === b.id ? 'Link copied' : "Copy the driver's trip link"}
                    onClick={() => actions.copyLink(b)}
                  >
                    <Link2 className={cn('h-3.5 w-3.5', actions.copiedId === b.id && 'text-emerald-600')} />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    title="Send the trip link on WhatsApp"
                    onClick={() => actions.whatsApp(b)}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
              {isEditable(b) && (
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8" title="Edit booking" onClick={() => actions.edit(b)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              )}
              {open && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive hover:bg-destructive/10"
                  title="Cancel booking"
                  onClick={() => actions.cancel(b)}
                >
                  <XCircle className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          );
        },
        meta: { thClassName: 'pr-4', tdClassName: 'pr-4' },
      },
    ],
    [actions]
  );
