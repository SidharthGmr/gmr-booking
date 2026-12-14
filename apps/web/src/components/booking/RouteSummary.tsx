import type { ILocation } from '@taxi/shared';
import { cn } from '@/lib/utils';

/** Compact A → B address block. */
export function RouteSummary({
  pickup,
  dropoff,
  compact,
}: {
  pickup: Pick<ILocation, 'address'>;
  dropoff: Pick<ILocation, 'address'>;
  compact?: boolean;
}) {
  return (
    <div className="relative space-y-3">
      <span className="absolute left-[7px] top-4 h-[calc(100%-28px)] w-0.5 bg-ink-200" />
      {[
        { label: 'Pickup', address: pickup.address, dot: 'bg-brand-400' },
        { label: 'Drop-off', address: dropoff.address, dot: 'bg-emerald-400' },
      ].map((p) => (
        <div key={p.label} className="relative flex gap-3">
          <span className={cn('mt-1 h-4 w-4 shrink-0 rounded-full border-[3px] border-white shadow ring-1 ring-ink-200', p.dot)} />
          <div className="min-w-0">
            {!compact && <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{p.label}</p>}
            <p className={cn('text-sm text-ink-800', compact ? 'line-clamp-1' : 'line-clamp-2')}>{p.address}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
