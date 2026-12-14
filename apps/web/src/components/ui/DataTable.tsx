import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { EmptyState, ErrorState, Skeleton } from './Feedback';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Hide on small screens to keep tables readable on mobile. */
  hideOnMobile?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  isLoading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  empty?: { icon?: ReactNode; title: string; description?: string };
  onRowClick?: (row: T) => void;
  footer?: ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  isLoading,
  error,
  onRetry,
  empty,
  onRowClick,
  footer,
}: DataTableProps<T>) {
  if (error) return <ErrorState message={error.message} onRetry={onRetry} />;

  return (
    <>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-ink-100">
          <thead className="bg-ink-50/60">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn('table-head', c.hideOnMobile && 'hidden md:table-cell', c.className)}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 bg-white">
            {isLoading && !rows
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {columns.map((c) => (
                      <td key={c.key} className={cn('table-cell', c.hideOnMobile && 'hidden md:table-cell')}>
                        <Skeleton className="h-4 w-full max-w-[140px]" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows?.map((row) => (
                  <tr
                    key={rowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn('transition-colors', onRowClick && 'cursor-pointer hover:bg-brand-50/50')}
                  >
                    {columns.map((c) => (
                      <td
                        key={c.key}
                        className={cn('table-cell', c.hideOnMobile && 'hidden md:table-cell', c.className)}
                      >
                        {c.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {!isLoading && rows?.length === 0 && empty && (
        <EmptyState icon={empty.icon} title={empty.title} description={empty.description} />
      )}
      {footer}
    </>
  );
}
