'use client';
import ListToolbar, { SortDirection, SortOption, StatusOption } from '@/components/common/list-toolbar';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetAllVehicleTypes } from '@/hooks/service-hooks/useVehicleTypeService';
import { cn } from '@/lib/utils';
import { VEHICLE_STATUS_LABELS, VehicleStatus } from '@cms/types';
import { AlertTriangle } from 'lucide-react';

export type { SortDirection };

export interface VehicleFilterValue {
  search: string;
  /** `null` means every status. */
  status: VehicleStatus | null;
  vehicleTypeId: number | null;
  /** Insurance, fitness, permit or PUC lapsed or lapsing within 30 days. */
  expiringOnly: boolean;
  sortBy: string;
  sortDirection: SortDirection;
}

export const DEFAULT_VEHICLE_FILTER: VehicleFilterValue = {
  search: '',
  status: null,
  vehicleTypeId: null,
  expiringOnly: false,
  sortBy: 'registrationNumber',
  sortDirection: 'ASC',
};

const STATUS_OPTIONS: StatusOption<VehicleStatus | null>[] = [
  { label: 'All', value: null },
  { label: VEHICLE_STATUS_LABELS.ACTIVE, value: 'ACTIVE', dot: 'bg-emerald-500' },
  { label: VEHICLE_STATUS_LABELS.MAINTENANCE, value: 'MAINTENANCE', dot: 'bg-amber-500' },
  { label: VEHICLE_STATUS_LABELS.INACTIVE, value: 'INACTIVE', dot: 'bg-zinc-400' },
  { label: VEHICLE_STATUS_LABELS.RETIRED, value: 'RETIRED', dot: 'bg-rose-500' },
];

// Mirrors SORTABLE_COLUMNS in vehicle.repository.ts.
const SORT_OPTIONS: SortOption[] = [
  { value: 'registrationNumber', label: 'Registration' },
  { value: 'createdAt', label: 'Date added' },
  { value: 'make', label: 'Make' },
  { value: 'seatingCapacity', label: 'Seats' },
  { value: 'insuranceExpiry', label: 'Insurance expiry' },
  { value: 'status', label: 'Status' },
];

interface VehicleFilterProps {
  value: VehicleFilterValue;
  onChange: (patch: Partial<VehicleFilterValue>) => void;
  onReset: () => void;
  total?: number;
  loading?: boolean;
}

export default function VehicleFilter({ value, onChange, onReset, total, loading }: VehicleFilterProps) {
  // Every cab class, unpaged: the picker is a filter, not a listing.
  const vehicleTypes = useGetAllVehicleTypes({ showAllRecords: true });
  const classes = vehicleTypes.data?.data?.data?.data ?? [];

  const isFiltered =
    value.search !== DEFAULT_VEHICLE_FILTER.search ||
    value.status !== DEFAULT_VEHICLE_FILTER.status ||
    value.vehicleTypeId !== DEFAULT_VEHICLE_FILTER.vehicleTypeId ||
    value.expiringOnly !== DEFAULT_VEHICLE_FILTER.expiringOnly ||
    value.sortBy !== DEFAULT_VEHICLE_FILTER.sortBy ||
    value.sortDirection !== DEFAULT_VEHICLE_FILTER.sortDirection;

  return (
    <ListToolbar<VehicleStatus | null>
      search={{ value: value.search, onChange: (search) => onChange({ search }), placeholder: 'Registration, make, model…' }}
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
          <Select
            value={value.vehicleTypeId == null ? 'ALL' : String(value.vehicleTypeId)}
            onValueChange={(next) => onChange({ vehicleTypeId: next === 'ALL' ? null : Number(next) })}
          >
            <SelectTrigger className="h-9 sm:w-44" aria-label="Cab class">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All cab classes</SelectItem>
              {classes.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={value.expiringOnly}
            onClick={() => onChange({ expiringOnly: !value.expiringOnly })}
            className={cn('h-9 gap-1.5 text-xs', value.expiringOnly && 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400')}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Papers expiring
          </Button>
        </>
      }
      isFiltered={isFiltered}
      onReset={onReset}
    />
  );
}
