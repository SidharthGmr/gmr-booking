'use client';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { FUEL_TYPE_LABELS, VehicleListItemDto } from '@cms/types';
import { ColumnDef } from '@tanstack/react-table';
import { Car, Pencil, Trash2, UserRound } from 'lucide-react';
import { useMemo } from 'react';

const HEADER = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

/** How soon a paper has to lapse before the table calls it out. */
const EXPIRY_WARNING_DAYS = 30;

const shortDate = (value: Date | string) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });

/**
 * A cab off the road for paperwork is a cab dispatch cannot use, so insurance, fitness and
 * permit are collapsed into one line that reports the *soonest* problem rather than three
 * columns nobody has room for.
 */
const paperworkState = (vehicle: VehicleListItemDto) => {
  const papers = [
    { label: 'Insurance', value: vehicle.insuranceExpiry },
    { label: 'Fitness', value: vehicle.fitnessExpiry },
    { label: 'Permit', value: vehicle.permitExpiry },
  ].filter((paper): paper is { label: string; value: Date | string } => !!paper.value);

  if (papers.length === 0) return { label: 'No papers on file', tone: 'text-muted-foreground' };

  const soonest = papers.reduce((worst, paper) => (new Date(paper.value).getTime() < new Date(worst.value).getTime() ? paper : worst));
  const days = Math.ceil((new Date(soonest.value).getTime() - Date.now()) / 86_400_000);

  if (days < 0) return { label: `${soonest.label} expired ${shortDate(soonest.value)}`, tone: 'text-rose-600 dark:text-rose-400 font-semibold' };
  if (days <= EXPIRY_WARNING_DAYS) return { label: `${soonest.label} expires in ${days}d`, tone: 'text-amber-600 dark:text-amber-400 font-semibold' };
  return { label: `${soonest.label} to ${shortDate(soonest.value)}`, tone: 'text-muted-foreground' };
};

export const useVehicleColumns = (editRecord: (id: number) => void, deleteRecord: (id: number) => void) =>
  useMemo<ColumnDef<VehicleListItemDto>[]>(
    () => [
      {
        id: 'registrationNumber',
        accessorKey: 'registrationNumber',
        enableSorting: false,
        header: () => <span className={HEADER}>Cab</span>,
        cell: ({ row }) => {
          const vehicle = row.original;
          const makeModel = [vehicle.make, vehicle.model].filter(Boolean).join(' ');
          return (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                {vehicle.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={vehicle.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <Car className="h-4 w-4 text-muted-foreground/50" />
                )}
              </span>
              <div className="min-w-0">
                <button type="button" onClick={() => editRecord(vehicle.id)} className="text-left font-mono text-sm font-semibold tracking-wide hover:underline">
                  {vehicle.registrationNumber}
                </button>
                <p className="truncate text-[11px] text-muted-foreground">{makeModel || vehicle.vehicleType?.name || '—'}</p>
              </div>
            </div>
          );
        },
        meta: { sortingKey: 'registrationNumber', thClassName: 'pl-4', tdClassName: 'pl-4' },
      },
      {
        id: 'vehicleType',
        enableSorting: false,
        header: () => <span className={HEADER}>Class</span>,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-sm">{row.original.vehicleType?.name ?? '—'}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.original.seatingCapacity} seats · {FUEL_TYPE_LABELS[row.original.fuelType]}
            </p>
          </div>
        ),
        meta: { thClassName: 'hidden sm:table-cell', tdClassName: 'hidden sm:table-cell' },
      },
      {
        id: 'driver',
        enableSorting: false,
        header: () => <span className={HEADER}>Usual driver</span>,
        cell: ({ row }) =>
          row.original.driver ? (
            <div className="flex items-center gap-1.5 text-xs">
              <UserRound className="h-3.5 w-3.5 text-muted-foreground/60" />
              <span className="truncate">{row.original.driver.name}</span>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">Unassigned</span>
          ),
        meta: { thClassName: 'hidden lg:table-cell', tdClassName: 'hidden lg:table-cell' },
      },
      {
        id: 'paperwork',
        enableSorting: false,
        header: () => <span className={HEADER}>Papers</span>,
        cell: ({ row }) => {
          const state = paperworkState(row.original);
          return <span className={`text-[11px] ${state.tone}`}>{state.label}</span>;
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
              aria-label={`Edit ${row.original.registrationNumber}`}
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
              aria-label={`Remove ${row.original.registrationNumber}`}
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
