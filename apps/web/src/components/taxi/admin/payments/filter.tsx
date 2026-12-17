'use client';
import ListToolbar, { SortDirection, SortOption, StatusOption } from '@/components/common/list-toolbar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PAYMENT_MODE_LABELS, PAYMENT_STATUS_LABELS, PaymentMode, PaymentStatus } from '@cms/types';

export type { SortDirection };

export interface PaymentsFilterValue {
  search: string;
  /** `null` means every status. */
  status: PaymentStatus | null;
  paymentMethod: PaymentMode | null;
  sortBy: string;
  sortDirection: SortDirection;
}

export const DEFAULT_PAYMENTS_FILTER: PaymentsFilterValue = {
  search: '',
  status: null,
  paymentMethod: null,
  sortBy: 'createdAt',
  sortDirection: 'DESC',
};

const STATUS_OPTIONS: StatusOption<PaymentStatus | null>[] = [
  { label: 'All', value: null },
  { label: PAYMENT_STATUS_LABELS.UNPAID, value: 'UNPAID', dot: 'bg-amber-500' },
  { label: PAYMENT_STATUS_LABELS.PARTIALLY_PAID, value: 'PARTIALLY_PAID', dot: 'bg-sky-500' },
  { label: PAYMENT_STATUS_LABELS.PAID, value: 'PAID', dot: 'bg-emerald-500' },
  { label: PAYMENT_STATUS_LABELS.REFUNDED, value: 'REFUNDED', dot: 'bg-violet-500' },
];

// Mirrors SORTABLE_COLUMNS in payment.repository.ts - anything else falls back to createdAt.
const SORT_OPTIONS: SortOption[] = [
  { value: 'createdAt', label: 'Date raised' },
  { value: 'collectedAt', label: 'Date collected' },
  { value: 'amount', label: 'Amount' },
  { value: 'status', label: 'Status' },
];

interface PaymentsFilterProps {
  value: PaymentsFilterValue;
  onChange: (patch: Partial<PaymentsFilterValue>) => void;
  onReset: () => void;
  total?: number;
  loading?: boolean;
}

/**
 * The payments ledger's wiring of the shared ListToolbar.
 *
 * Search covers the booking number, the rider's name and their phone - the three things
 * someone has to hand when they ring up about a fare. The payment method sits in
 * `leading` because the office reconciles cash separately from everything else, so it is
 * reached for often enough not to hide behind the filter toggle.
 */
export default function PaymentsFilter({ value, onChange, onReset, total, loading }: PaymentsFilterProps) {
  const isFiltered =
    value.search !== DEFAULT_PAYMENTS_FILTER.search ||
    value.status !== DEFAULT_PAYMENTS_FILTER.status ||
    value.paymentMethod !== DEFAULT_PAYMENTS_FILTER.paymentMethod ||
    value.sortBy !== DEFAULT_PAYMENTS_FILTER.sortBy ||
    value.sortDirection !== DEFAULT_PAYMENTS_FILTER.sortDirection;

  return (
    <ListToolbar<PaymentStatus | null>
      search={{ value: value.search, onChange: (search) => onChange({ search }), placeholder: 'Booking no., rider or phone…' }}
      status={{ value: value.status, onChange: (status) => onChange({ status }), options: STATUS_OPTIONS, total, loading }}
      sort={{
        value: value.sortBy,
        onChange: (sortBy) => onChange({ sortBy }),
        options: SORT_OPTIONS,
        direction: value.sortDirection,
        onDirectionChange: (sortDirection) => onChange({ sortDirection }),
      }}
      leading={
        <Select
          value={value.paymentMethod ?? 'ALL'}
          onValueChange={(next) => onChange({ paymentMethod: next === 'ALL' ? null : (next as PaymentMode) })}
        >
          <SelectTrigger className="h-9 sm:w-44" aria-label="Payment method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All methods</SelectItem>
            {(Object.keys(PAYMENT_MODE_LABELS) as PaymentMode[]).map((mode) => (
              <SelectItem key={mode} value={mode}>
                {PAYMENT_MODE_LABELS[mode]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
      isFiltered={isFiltered}
      onReset={onReset}
    />
  );
}
