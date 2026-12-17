'use client';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { BookingListItemDto, TRIP_TYPE_LABELS } from '@cms/types';
import { ColumnDef } from '@tanstack/react-table';
import { CarTaxiFront, MapPin, Pencil, Trash2, User } from 'lucide-react';
import { useMemo } from 'react';

const HEADER = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** Date and time together: for a dispatcher the two are never useful apart. */
const formatPickup = (value: Date | string) => {
  const date = new Date(value);
  return {
    date: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    time: date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    isPast: date.getTime() < Date.now(),
  };
};

// Table layout for the bookings list. Sorting is driven by the toolbar's Sort control.
export const useBookingColumns = (editRecord: (id: number) => void, deleteRecord: (id: number) => void) =>
  useMemo<ColumnDef<BookingListItemDto>[]>(
    () => [
      {
        id: 'bookingNumber',
        accessorKey: 'bookingNumber',
        enableSorting: false,
        header: () => <span className={HEADER}>Booking</span>,
        cell: ({ row }) => {
          const booking = row.original;
          return (
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => editRecord(booking.id)}
                className="text-left font-mono text-xs font-semibold hover:underline"
                title={booking.bookingNumber}
              >
                {booking.bookingNumber}
              </button>
              <p className="truncate text-[11px] text-muted-foreground">{TRIP_TYPE_LABELS[booking.tripType]}</p>
            </div>
          );
        },
        meta: { sortingKey: 'bookingNumber', thClassName: 'pl-4', tdClassName: 'pl-4' },
      },
      {
        id: 'pickupAt',
        accessorKey: 'pickupAt',
        enableSorting: false,
        header: () => <span className={HEADER}>Pickup</span>,
        cell: ({ row }) => {
          const { date, time, isPast } = formatPickup(row.original.pickupAt);
          return (
            <div className="min-w-0">
              {/* A pickup in the past on an open booking is the one thing worth colouring. */}
              <p className={isPast ? 'text-sm font-semibold text-rose-600 dark:text-rose-400' : 'text-sm font-semibold'}>{date}</p>
              <p className="text-[11px] text-muted-foreground">{time}</p>
            </div>
          );
        },
        meta: { sortingKey: 'pickupAt' },
      },
      {
        id: 'customerName',
        accessorKey: 'customerName',
        enableSorting: false,
        header: () => <span className={HEADER}>Customer</span>,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{row.original.customerName}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.original.customerPhone}</p>
          </div>
        ),
        meta: { sortingKey: 'customerName' },
      },
      {
        id: 'route',
        enableSorting: false,
        header: () => <span className={HEADER}>Route</span>,
        cell: ({ row }) => (
          <div className="flex max-w-[260px] min-w-0 flex-col gap-0.5 text-[11px]">
            <span className="flex items-center gap-1 truncate" title={row.original.pickupAddress}>
              <MapPin className="h-3 w-3 shrink-0 text-emerald-500" />
              <span className="truncate">{row.original.pickupAddress}</span>
            </span>
            {row.original.dropAddress ? (
              <span className="flex items-center gap-1 truncate text-muted-foreground" title={row.original.dropAddress}>
                <MapPin className="h-3 w-3 shrink-0 text-rose-500" />
                <span className="truncate">{row.original.dropAddress}</span>
              </span>
            ) : null}
          </div>
        ),
        meta: { thClassName: 'hidden lg:table-cell', tdClassName: 'hidden lg:table-cell' },
      },
      {
        id: 'assignment',
        enableSorting: false,
        header: () => <span className={HEADER}>Driver / Cab</span>,
        cell: ({ row }) => {
          const { driver, vehicle, vehicleType } = row.original;
          if (!driver && !vehicle) {
            return <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">Unassigned</span>;
          }
          return (
            <div className="min-w-0 text-[11px]">
              {driver ? (
                <span className="flex items-center gap-1 truncate">
                  <User className="h-3 w-3 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium">{driver.name}</span>
                </span>
              ) : null}
              <span className="flex items-center gap-1 truncate text-muted-foreground">
                <CarTaxiFront className="h-3 w-3 shrink-0" />
                <span className="truncate">{vehicle?.registrationNumber ?? vehicleType?.name ?? '—'}</span>
              </span>
            </div>
          );
        },
        meta: { thClassName: 'hidden md:table-cell', tdClassName: 'hidden md:table-cell' },
      },
      {
        id: 'status',
        accessorKey: 'status',
        enableSorting: false,
        header: () => <span className={HEADER}>Status</span>,
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: { sortingKey: 'status' },
      },
      {
        id: 'totalFare',
        accessorKey: 'totalFare',
        enableSorting: false,
        header: () => <span className={HEADER}>Fare</span>,
        cell: ({ row }) => {
          const { totalFare, balanceDue, paymentStatus } = row.original;
          return (
            <div className="min-w-0 text-right">
              <p className="text-sm font-semibold tabular-nums">{currency.format(totalFare)}</p>
              {/* The outstanding amount is the part somebody has to collect, so it is what
                  the second line shows rather than repeating the status word. */}
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {balanceDue > 0 ? `${currency.format(balanceDue)} due` : <StatusBadge status={paymentStatus} size="xs" variant="dot" />}
              </p>
            </div>
          );
        },
        meta: { sortingKey: 'totalFare', thClassName: 'text-right', tdClassName: 'text-right' },
      },
      {
        id: 'actions',
        enableSorting: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              onClick={() => editRecord(row.original.id)}
              aria-label={`Open ${row.original.bookingNumber}`}
              title="Open booking"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => deleteRecord(row.original.id)}
              aria-label={`Delete ${row.original.bookingNumber}`}
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ),
        meta: { thClassName: 'w-24 pr-4', tdClassName: 'pr-4' },
      },
    ],
    [editRecord, deleteRecord]
  );
