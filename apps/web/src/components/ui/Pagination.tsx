import type { PaginationMeta } from '@taxi/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface PaginationProps {
  meta: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="flex items-center justify-between gap-3 border-t border-ink-100 px-4 py-3 text-sm text-ink-500">
      <p>
        Showing <span className="font-semibold text-ink-800">{from}</span>–
        <span className="font-semibold text-ink-800">{to}</span> of{' '}
        <span className="font-semibold text-ink-800">{meta.total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
          icon={<ChevronLeft className="h-4 w-4" />}
          aria-label="Previous page"
        />
        <span className="hidden sm:inline">
          Page {meta.page} of {meta.totalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
          icon={<ChevronRight className="h-4 w-4" />}
          aria-label="Next page"
        />
      </div>
    </div>
  );
}
