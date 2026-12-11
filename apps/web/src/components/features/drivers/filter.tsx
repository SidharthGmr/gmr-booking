'use client';
import ListToolbar, { SortDirection, SortOption, StatusOption } from '@/components/common/list-toolbar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DRIVER_STATUS_LABELS, DriverStatus } from '@cms/types';
import { AlertTriangle } from 'lucide-react';

export type { SortDirection };

export interface DriverFilterValue {
  search: string;
  /** `null` means every status. */
  status: DriverStatus | null;
  /** Licence lapsed, or lapsing within 30 days. */
  expiringOnly: boolean;
  sortBy: string;
  sortDirection: SortDirection;
}

export const DEFAULT_DRIVER_FILTER: DriverFilterValue = {
  search: '',
  status: null,
  expiringOnly: false,
  sortBy: 'name',
  sortDirection: 'ASC',
};

const STATUS_OPTIONS: StatusOption<DriverStatus | null>[] = [
  { label: 'All', value: null },
  { label: DRIVER_STATUS_LABELS.AVAILABLE, value: 'AVAILABLE', dot: 'bg-emerald-500' },
  { label: DRIVER_STATUS_LABELS.ON_TRIP, value: 'ON_TRIP', dot: 'bg-violet-500' },
  { label: DRIVER_STATUS_LABELS.OFF_DUTY, value: 'OFF_DUTY', dot: 'bg-zinc-400' },
  { label: DRIVER_STATUS_LABELS.ON_LEAVE, value: 'ON_LEAVE', dot: 'bg-amber-500' },
  { label: DRIVER_STATUS_LABELS.SUSPENDED, value: 'SUSPENDED', dot: 'bg-rose-500' },
];

// Mirrors SORTABLE_COLUMNS in driver.repository.ts.
const SORT_OPTIONS: SortOption[] = [
  { value: 'name', label: 'Name' },
  { value: 'createdAt', label: 'Date added' },
  { value: 'totalTrips', label: 'Trips' },
  { value: 'rating', label: 'Rating' },
  { value: 'licenseExpiry', label: 'Licence expiry' },
  { value: 'status', label: 'Status' },
];

interface DriverFilterProps {
  value: DriverFilterValue;
  onChange: (patch: Partial<DriverFilterValue>) => void;
  onReset: () => void;
  total?: number;
  loading?: boolean;
}

export default function DriverFilter({ value, onChange, onReset, total, loading }: DriverFilterProps) {
  const isFiltered =
    value.search !== DEFAULT_DRIVER_FILTER.search ||
    value.status !== DEFAULT_DRIVER_FILTER.status ||
    value.expiringOnly !== DEFAULT_DRIVER_FILTER.expiringOnly ||
    value.sortBy !== DEFAULT_DRIVER_FILTER.sortBy ||
    value.sortDirection !== DEFAULT_DRIVER_FILTER.sortDirection;

  return (
    <ListToolbar<DriverStatus | null>
      search={{ value: value.search, onChange: (search) => onChange({ search }), placeholder: 'Name, phone, licence…' }}
      status={{ value: value.status, onChange: (status) => onChange({ status }), options: STATUS_OPTIONS, total, loading }}
      sort={{
        value: value.sortBy,
        onChange: (sortBy) => onChange({ sortBy }),
        options: SORT_OPTIONS,
        direction: value.sortDirection,
        onDirectionChange: (sortDirection) => onChange({ sortDirection }),
      }}
      leading={
        // A lapsed licence grounds a driver, so this is a one-click toggle rather than a
        // value buried in a dropdown.
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-pressed={value.expiringOnly}
          onClick={() => onChange({ expiringOnly: !value.expiringOnly })}
          className={cn('h-9 gap-1.5 text-xs', value.expiringOnly && 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400')}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Licence expiring
        </Button>
      }
      isFiltered={isFiltered}
      onReset={onReset}
    />
  );
}
