'use client';
import ListToolbar, { SortDirection, SortOption, StatusOption } from '@/components/common/list-toolbar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { RIDE_STATUS_LABELS, BookingStatus } from '@cms/types';

export type { SortDirection };

/** The quick date lens above the list; `all` leaves the pickup window alone. */
export type RideWhen = 'all' | 'upcoming';

export interface MyRidesFilterValue {
  search: string;
  /** `null` means every status. */
  status: BookingStatus | null;
  when: RideWhen;
  sortBy: string;
  sortDirection: SortDirection;
}

export const DEFAULT_MY_RIDES_FILTER: MyRidesFilterValue = {
  search: '',
  status: null,
  when: 'all',
  sortBy: 'pickupAt',
  sortDirection: 'DESC',
};

// The rider's own words for each state, the same ones the badge on each row shows.
const STATUS_OPTIONS: StatusOption<BookingStatus | null>[] = [
  { label: 'All', value: null },
  { label: RIDE_STATUS_LABELS.PENDING, value: 'PENDING', dot: 'bg-amber-500' },
  { label: RIDE_STATUS_LABELS.CONFIRMED, value: 'CONFIRMED', dot: 'bg-sky-500' },
  { label: RIDE_STATUS_LABELS.ASSIGNED, value: 'ASSIGNED', dot: 'bg-indigo-500' },
  { label: RIDE_STATUS_LABELS.ON_TRIP, value: 'ON_TRIP', dot: 'bg-violet-500' },
  { label: RIDE_STATUS_LABELS.COMPLETED, value: 'COMPLETED', dot: 'bg-emerald-500' },
  { label: RIDE_STATUS_LABELS.CANCELLED, value: 'CANCELLED', dot: 'bg-rose-500' },
  { label: RIDE_STATUS_LABELS.NO_SHOW, value: 'NO_SHOW', dot: 'bg-zinc-400' },
];

// Mirrors SORTABLE_COLUMNS in booking.repository.ts - anything else is ignored server-side.
const SORT_OPTIONS: SortOption[] = [
  { value: 'pickupAt', label: 'Pickup time' },
  { value: 'createdAt', label: 'Date booked' },
  { value: 'totalFare', label: 'Fare' },
  { value: 'status', label: 'Status' },
  { value: 'bookingNumber', label: 'Booking no.' },
];

const WHEN_OPTIONS: { value: RideWhen; label: string }[] = [
  { value: 'all', label: 'All dates' },
  { value: 'upcoming', label: 'Upcoming' },
];

interface MyRidesFilterProps {
  value: MyRidesFilterValue;
  onChange: (patch: Partial<MyRidesFilterValue>) => void;
  onReset: () => void;
  total?: number;
  loading?: boolean;
}

// The rider's wiring of the shared ListToolbar: which statuses and sort fields exist here.
export default function MyRidesFilter({ value, onChange, onReset, total, loading }: MyRidesFilterProps) {
  const isFiltered =
    value.search !== DEFAULT_MY_RIDES_FILTER.search ||
    value.status !== DEFAULT_MY_RIDES_FILTER.status ||
    value.when !== DEFAULT_MY_RIDES_FILTER.when ||
    value.sortBy !== DEFAULT_MY_RIDES_FILTER.sortBy ||
    value.sortDirection !== DEFAULT_MY_RIDES_FILTER.sortDirection;

  return (
    <ListToolbar<BookingStatus | null>
      search={{ value: value.search, onChange: (search) => onChange({ search }), placeholder: 'Place, booking no. or driver…' }}
      status={{ value: value.status, onChange: (status) => onChange({ status }), options: STATUS_OPTIONS, total, loading }}
      sort={{
        value: value.sortBy,
        onChange: (sortBy) => onChange({ sortBy }),
        options: SORT_OPTIONS,
        direction: value.sortDirection,
        onDirectionChange: (sortDirection) => onChange({ sortDirection }),
      }}
      leading={
         
        <div className="flex items-center rounded-md border bg-background p-0.5">
          {WHEN_OPTIONS.map((option) => (
            <Button
              key={option.value}
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={value.when === option.value}
              onClick={() => onChange({ when: option.value })}
              className={cn('h-8 px-2.5 text-xs font-medium', value.when === option.value ? 'bg-primary/10 text-primary' : 'text-muted-foreground')}
            >
              {option.label}
            </Button>
          ))}
        </div>
      }
      isFiltered={isFiltered}
      onReset={onReset}
    />
  );
}
