'use client';
import ListToolbar, { SortDirection, SortOption, StatusOption } from '@/components/common/list-toolbar';
import { RIDE_STATUS_LABELS, BookingStatus } from '@cms/types';

export type { SortDirection };

export interface DriverRidesFilterValue {
  search: string;
  /** `null` means every status. */
  status: BookingStatus | null;
  sortBy: string;
  sortDirection: SortDirection;
}

export const DEFAULT_DRIVER_RIDES_FILTER: DriverRidesFilterValue = {
  search: '',
  status: null,
  sortBy: 'pickupAt',
  sortDirection: 'DESC',
};

/**
 * Only the states a finished or abandoned trip can be in.
 *
 * A driver's history is a record of work done, so the live states - looking for a driver,
 * on the way, on trip - are left out: those belong to the dashboard, where the ride is
 * still happening, and filtering history by them returns nothing worth reading.
 */
const STATUS_OPTIONS: StatusOption<BookingStatus | null>[] = [
  { label: 'All', value: null },
  { label: RIDE_STATUS_LABELS.COMPLETED, value: 'COMPLETED', dot: 'bg-emerald-500' },
  { label: RIDE_STATUS_LABELS.CANCELLED, value: 'CANCELLED', dot: 'bg-rose-500' },
  { label: RIDE_STATUS_LABELS.NO_SHOW, value: 'NO_SHOW', dot: 'bg-zinc-400' },
];

// Mirrors SORTABLE_COLUMNS in booking.repository.ts - anything else is ignored server-side.
const SORT_OPTIONS: SortOption[] = [
  { value: 'pickupAt', label: 'Pickup time' },
  { value: 'totalFare', label: 'Fare' },
  { value: 'customerName', label: 'Rider' },
  { value: 'status', label: 'Status' },
  { value: 'bookingNumber', label: 'Booking no.' },
];

interface DriverRidesFilterProps {
  value: DriverRidesFilterValue;
  onChange: (patch: Partial<DriverRidesFilterValue>) => void;
  onReset: () => void;
  total?: number;
  loading?: boolean;
}

/**
 * The driver's wiring of the shared ListToolbar.
 *
 * There is no date lens here, unlike the rider's: `GET /driver/rides` accepts a status, a
 * search and a sort, but not the pickup window, so offering one would be a control that
 * quietly did nothing.
 */
export default function DriverRidesFilter({ value, onChange, onReset, total, loading }: DriverRidesFilterProps) {
  const isFiltered =
    value.search !== DEFAULT_DRIVER_RIDES_FILTER.search ||
    value.status !== DEFAULT_DRIVER_RIDES_FILTER.status ||
    value.sortBy !== DEFAULT_DRIVER_RIDES_FILTER.sortBy ||
    value.sortDirection !== DEFAULT_DRIVER_RIDES_FILTER.sortDirection;

  return (
    <ListToolbar<BookingStatus | null>
      search={{ value: value.search, onChange: (search) => onChange({ search }), placeholder: 'Rider, place or booking no.…' }}
      status={{ value: value.status, onChange: (status) => onChange({ status }), options: STATUS_OPTIONS, total, loading }}
      sort={{
        value: value.sortBy,
        onChange: (sortBy) => onChange({ sortBy }),
        options: SORT_OPTIONS,
        direction: value.sortDirection,
        onDirectionChange: (sortDirection) => onChange({ sortDirection }),
      }}
      isFiltered={isFiltered}
      onReset={onReset}
    />
  );
}
