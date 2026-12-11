'use client';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { VehicleTypeListItemDto } from '@cms/types';
import { ColumnDef } from '@tanstack/react-table';
import { Briefcase, Car, Pencil, Trash2, Users } from 'lucide-react';
import { useMemo } from 'react';

const HEADER = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const useVehicleTypeColumns = (editRecord: (id: number) => void, deleteRecord: (id: number) => void) =>
  useMemo<ColumnDef<VehicleTypeListItemDto>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        enableSorting: false,
        header: () => <span className={HEADER}>Cab class</span>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <Car className="h-4 w-4 text-muted-foreground/50" />
                )}
              </span>
              <div className="min-w-0">
                <button type="button" onClick={() => editRecord(item.id)} className="text-left text-sm font-semibold hover:underline">
                  {item.name}
                </button>
                <p className="truncate font-mono text-[11px] text-muted-foreground">{item.slug}</p>
              </div>
            </div>
          );
        },
        meta: { sortingKey: 'name', thClassName: 'pl-4', tdClassName: 'pl-4' },
      },
      {
        id: 'capacity',
        enableSorting: false,
        header: () => <span className={HEADER}>Capacity</span>,
        cell: ({ row }) => (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {row.original.passengerCapacity}
            </span>
            <span className="flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5" />
              {row.original.luggageCapacity}
            </span>
          </div>
        ),
        meta: { thClassName: 'hidden sm:table-cell', tdClassName: 'hidden sm:table-cell' },
      },
      {
        id: 'baseFare',
        accessorKey: 'baseFare',
        enableSorting: false,
        header: () => <span className={HEADER}>Price card</span>,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="text-sm font-semibold tabular-nums">{currency.format(row.original.baseFare)} base</p>
            <p className="truncate text-[11px] text-muted-foreground tabular-nums">
              {currency.format(row.original.perKmRate)}/km · min {currency.format(row.original.minimumFare)}
            </p>
          </div>
        ),
        meta: { sortingKey: 'baseFare' },
      },
      {
        id: 'vehicleCount',
        enableSorting: false,
        header: () => <span className={HEADER}>Cabs</span>,
        cell: ({ row }) => <span className="text-sm tabular-nums">{row.original.vehicleCount ?? 0}</span>,
        meta: { thClassName: 'hidden lg:table-cell', tdClassName: 'hidden lg:table-cell' },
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
              aria-label={`Edit ${row.original.name}`}
              title="Edit"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => deleteRecord(row.original.id)}
              aria-label={`Remove ${row.original.name}`}
              title="Remove"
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
