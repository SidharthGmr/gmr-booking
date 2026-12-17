'use client';
import ListToolbar, { SortDirection, SortOption, StatusOption } from '@/components/common/list-toolbar';
import { PAYMENT_STATUS_LABELS, PaymentStatus } from '@cms/types';

export type { SortDirection };

export interface MyPaymentsFilterValue {
  search: string;
  /** `null` means every status. */
  status: PaymentStatus | null;
  sortBy: string;
  sortDirection: SortDirection;
}

export const DEFAULT_MY_PAYMENTS_FILTER: MyPaymentsFilterValue = {
  search: '',
  status: null,
  sortBy: 'createdAt',
  sortDirection: 'DESC',
};

/**
 * No payment-method filter here, unlike the office's ledger.
 *
 * Every rider fare is settled in cash today, so the control would have one option and
 * explain nothing. It belongs on the admin screen, where reconciling one method against
 * another is the job.
 */
const STATUS_OPTIONS: StatusOption<PaymentStatus | null>[] = [
  { label: 'All', value: null },
  { label: PAYMENT_STATUS_LABELS.UNPAID, value: 'UNPAID', dot: 'bg-amber-500' },
  { label: PAYMENT_STATUS_LABELS.PAID, value: 'PAID', dot: 'bg-emerald-500' },
  { label: PAYMENT_STATUS_LABELS.REFUNDED, value: 'REFUNDED', dot: 'bg-violet-500' },
];

// Mirrors SORTABLE_COLUMNS in payment.repository.ts - anything else falls back to createdAt.
const SORT_OPTIONS: SortOption[] = [
  { value: 'createdAt', label: 'Date raised' },
  { value: 'collectedAt', label: 'Date paid' },
  { value: 'amount', label: 'Amount' },
  { value: 'status', label: 'Status' },
];

interface MyPaymentsFilterProps {
  value: MyPaymentsFilterValue;
  onChange: (patch: Partial<MyPaymentsFilterValue>) => void;
  onReset: () => void;
  total?: number;
  loading?: boolean;
}

// The rider's wiring of the shared ListToolbar: their own receipts, nothing else.
export default function MyPaymentsFilter({ value, onChange, onReset, total, loading }: MyPaymentsFilterProps) {
  const isFiltered =
    value.search !== DEFAULT_MY_PAYMENTS_FILTER.search ||
    value.status !== DEFAULT_MY_PAYMENTS_FILTER.status ||
    value.sortBy !== DEFAULT_MY_PAYMENTS_FILTER.sortBy ||
    value.sortDirection !== DEFAULT_MY_PAYMENTS_FILTER.sortDirection;

  return (
    <ListToolbar<PaymentStatus | null>
      search={{ value: value.search, onChange: (search) => onChange({ search }), placeholder: 'Booking number…' }}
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
