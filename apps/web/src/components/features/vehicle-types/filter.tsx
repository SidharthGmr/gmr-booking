'use client';
import ListToolbar, { SortDirection, SortOption, STATUS_FILTER_OPTIONS } from '@/components/common/list-toolbar';
import { Status } from '@cms/types';

export type { SortDirection };

export interface VehicleTypeFilterValue {
  search: string;
  /** `null` means every status. */
  status: Status | null;
  sortBy: string;
  sortDirection: SortDirection;
}

export const DEFAULT_VEHICLE_TYPE_FILTER: VehicleTypeFilterValue = {
  search: '',
  status: null,
  sortBy: 'displayOrder',
  sortDirection: 'ASC',
};

// Mirrors SORTABLE_COLUMNS in vehicle-type.repository.ts.
const SORT_OPTIONS: SortOption[] = [
  { value: 'displayOrder', label: 'Display order' },
  { value: 'name', label: 'Name' },
  { value: 'baseFare', label: 'Base fare' },
  { value: 'perKmRate', label: 'Per-km rate' },
  { value: 'createdAt', label: 'Date added' },
  { value: 'status', label: 'Status' },
];

interface VehicleTypeFilterProps {
  value: VehicleTypeFilterValue;
  onChange: (patch: Partial<VehicleTypeFilterValue>) => void;
  onReset: () => void;
  total?: number;
  loading?: boolean;
}

export default function VehicleTypeFilter({ value, onChange, onReset, total, loading }: VehicleTypeFilterProps) {
  const isFiltered =
    value.search !== DEFAULT_VEHICLE_TYPE_FILTER.search ||
    value.status !== DEFAULT_VEHICLE_TYPE_FILTER.status ||
    value.sortBy !== DEFAULT_VEHICLE_TYPE_FILTER.sortBy ||
    value.sortDirection !== DEFAULT_VEHICLE_TYPE_FILTER.sortDirection;

  return (
    <ListToolbar<Status | null>
      search={{ value: value.search, onChange: (search) => onChange({ search }), placeholder: 'Class name or slug…' }}
      status={{ value: value.status, onChange: (status) => onChange({ status }), options: STATUS_FILTER_OPTIONS, total, loading }}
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
