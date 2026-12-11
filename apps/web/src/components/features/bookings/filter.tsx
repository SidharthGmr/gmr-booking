'use client';
import ListToolbar, { SortDirection, SortOption, StatusOption } from '@/components/common/list-toolbar';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { BOOKING_STATUS_LABELS, BookingStatus, TRIP_TYPE_LABELS, TripType } from '@cms/types';

export type { SortDirection };

/** The quick date lens above the table; `all` leaves the pickup window alone. */
export type BookingWhen = 'all' | 'today' | 'upcoming';

export interface BookingFilterValue {
  search: string;
  /** `null` means every status. */
  status: BookingStatus | null;
  tripType: TripType | null;
  when: BookingWhen;
  sortBy: string;
  sortDirection: SortDirection;
}

export const DEFAULT_BOOKING_FILTER: BookingFilterValue = {
  search: '',
  status: null,
  tripType: null,
  when: 'upcoming',
  sortBy: 'pickupAt',
  sortDirection: 'ASC',
};

const STATUS_OPTIONS: StatusOption<BookingStatus | null>[] = [
  { label: 'All', value: null },
  { label: BOOKING_STATUS_LABELS.PENDING, value: 'PENDING', dot: 'bg-amber-500' },
  { label: BOOKING_STATUS_LABELS.CONFIRMED, value: 'CONFIRMED', dot: 'bg-sky-500' },
  { label: BOOKING_STATUS_LABELS.ASSIGNED, value: 'ASSIGNED', dot: 'bg-indigo-500' },
  { label: BOOKING_STATUS_LABELS.ON_TRIP, value: 'ON_TRIP', dot: 'bg-violet-500' },
  { label: BOOKING_STATUS_LABELS.COMPLETED, value: 'COMPLETED', dot: 'bg-emerald-500' },
  { label: BOOKING_STATUS_LABELS.CANCELLED, value: 'CANCELLED', dot: 'bg-rose-500' },
  { label: BOOKING_STATUS_LABELS.NO_SHOW, value: 'NO_SHOW', dot: 'bg-zinc-400' },
];

// Mirrors SORTABLE_COLUMNS in booking.repository.ts - anything else is ignored server-side.
const SORT_OPTIONS: SortOption[] = [
  { value: 'pickupAt', label: 'Pickup time' },
  { value: 'createdAt', label: 'Date booked' },
  { value: 'bookingNumber', label: 'Booking no.' },
  { value: 'customerName', label: 'Customer' },
  { value: 'totalFare', label: 'Fare' },
  { value: 'status', label: 'Status' },
];

const WHEN_OPTIONS: { value: BookingWhen; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'today', label: 'Today' },
  { value: 'all', label: 'All dates' },
];

interface BookingFilterProps {
  value: BookingFilterValue;
  onChange: (patch: Partial<BookingFilterValue>) => void;
  onReset: () => void;
  total?: number;
  loading?: boolean;
}

export default function BookingFilter({ value, onChange, onReset, total, loading }: BookingFilterProps) {
  const isFiltered =
    value.search !== DEFAULT_BOOKING_FILTER.search ||
    value.status !== DEFAULT_BOOKING_FILTER.status ||
    value.tripType !== DEFAULT_BOOKING_FILTER.tripType ||
    value.when !== DEFAULT_BOOKING_FILTER.when ||
    value.sortBy !== DEFAULT_BOOKING_FILTER.sortBy ||
    value.sortDirection !== DEFAULT_BOOKING_FILTER.sortDirection;

  return (
    <ListToolbar<BookingStatus | null>
      search={{
        value: value.search,
        onChange: (search) => onChange({ search }),
        placeholder: 'Booking no., customer, phone…',
      }}
      status={{ value: value.status, onChange: (status) => onChange({ status }), options: STATUS_OPTIONS, total, loading }}
      sort={{
        value: value.sortBy,
        onChange: (sortBy) => onChange({ sortBy }),
        options: SORT_OPTIONS,
        direction: value.sortDirection,
        onDirectionChange: (sortDirection) => onChange({ sortDirection }),
      }}
      leading={
        <>
          {/* A dispatcher lives in "what is coming up", so the date lens is a segmented
              control rather than another dropdown to open. */}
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

          <Select
            value={value.tripType ?? 'ALL'}
            onValueChange={(next) => onChange({ tripType: next === 'ALL' ? null : (next as TripType) })}
          >
            <SelectTrigger className="h-9 sm:w-44" aria-label="Trip type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All trip types</SelectItem>
              {(Object.keys(TRIP_TYPE_LABELS) as TripType[]).map((tripType) => (
                <SelectItem key={tripType} value={tripType}>
                  {TRIP_TYPE_LABELS[tripType]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      }
      isFiltered={isFiltered}
      onReset={onReset}
    />
  );
}
