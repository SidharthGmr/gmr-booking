'use client';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { DriverListItemDto } from '@cms/types';
import { ColumnDef } from '@tanstack/react-table';
import { Pencil, Star, Trash2, UserRound } from 'lucide-react';
import { useMemo } from 'react';

const HEADER = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

/** How soon a licence has to lapse before the table calls it out. */
const EXPIRY_WARNING_DAYS = 30;

const licenceState = (expiry: Date | string | null) => {
  if (!expiry) return { label: 'No expiry on file', tone: 'text-muted-foreground' };
  const date = new Date(expiry);
  const days = Math.ceil((date.getTime() - Date.now()) / 86_400_000);
  if (days < 0) return { label: `Expired ${date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}`, tone: 'text-rose-600 dark:text-rose-400 font-semibold' };
  if (days <= EXPIRY_WARNING_DAYS) return { label: `Expires in ${days}d`, tone: 'text-amber-600 dark:text-amber-400 font-semibold' };
  return { label: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }), tone: 'text-muted-foreground' };
};

export const useDriverColumns = (editRecord: (id: number) => void, deleteRecord: (id: number) => void) =>
  useMemo<ColumnDef<DriverListItemDto>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        enableSorting: false,
        header: () => <span className={HEADER}>Driver</span>,
        cell: ({ row }) => {
          const driver = row.original;
          return (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted/40">
                {driver.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={driver.photoUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <UserRound className="h-4 w-4 text-muted-foreground/50" />
                )}
              </span>
              <div className="min-w-0">
                <button type="button" onClick={() => editRecord(driver.id)} className="text-left text-sm font-semibold hover:underline">
                  {driver.name}
                </button>
                <p className="truncate text-[11px] text-muted-foreground">{driver.phone}</p>
              </div>
            </div>
          );
        },
        meta: { sortingKey: 'name', thClassName: 'pl-4', tdClassName: 'pl-4' },
      },
      {
        id: 'licenseNumber',
        enableSorting: false,
        header: () => <span className={HEADER}>Licence</span>,
        cell: ({ row }) => {
          const state = licenceState(row.original.licenseExpiry);
          return (
            <div className="min-w-0">
              <p className="truncate font-mono text-xs">{row.original.licenseNumber}</p>
              <p className={`truncate text-[11px] ${state.tone}`}>{state.label}</p>
            </div>
          );
        },
        meta: { thClassName: 'hidden sm:table-cell', tdClassName: 'hidden sm:table-cell' },
      },
      {
        id: 'city',
        accessorKey: 'city',
        enableSorting: false,
        header: () => <span className={HEADER}>City</span>,
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.city || '—'}</span>,
        meta: { thClassName: 'hidden lg:table-cell', tdClassName: 'hidden lg:table-cell' },
      },
      {
        id: 'totalTrips',
        accessorKey: 'totalTrips',
        enableSorting: false,
        header: () => <span className={HEADER}>Trips</span>,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tabular-nums">{row.original.totalTrips}</span>
            {row.original.rating != null ? (
              <span className="flex items-center gap-0.5 text-[11px] text-amber-500">
                <Star className="h-3 w-3 fill-current" />
                {row.original.rating.toFixed(1)}
              </span>
            ) : null}
          </div>
        ),
        meta: { sortingKey: 'totalTrips', thClassName: 'hidden md:table-cell', tdClassName: 'hidden md:table-cell' },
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
