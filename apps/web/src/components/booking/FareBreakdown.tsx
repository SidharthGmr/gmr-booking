import { Clock, Route } from 'lucide-react';
import { formatDistance, formatDuration, formatMoney } from '@/lib/utils';

interface FareBreakdownProps {
  distanceKm: number;
  durationMin: number;
  baseFare: number;
  perKmRate: number;
  total: number;
  minimumFare?: number;
  label?: string;
}

export function FareBreakdown({
  distanceKm,
  durationMin,
  baseFare,
  perKmRate,
  total,
  minimumFare,
  label = 'Estimated fare',
}: FareBreakdownProps) {
  const distanceFare = Math.round(distanceKm * perKmRate * 100) / 100;
  const minimumApplied = minimumFare !== undefined && baseFare + distanceFare < minimumFare;

  return (
    <div className="rounded-2xl bg-ink-900 p-5 text-white">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-400">{label}</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight text-brand-400">{formatMoney(total)}</p>
        </div>
        <div className="space-y-1 text-right text-sm text-ink-300">
          <p className="flex items-center justify-end gap-1.5">
            <Route className="h-4 w-4" /> {formatDistance(distanceKm)}
          </p>
          <p className="flex items-center justify-end gap-1.5">
            <Clock className="h-4 w-4" /> ~{formatDuration(durationMin)}
          </p>
        </div>
      </div>
      <dl className="mt-4 space-y-1.5 border-t border-ink-700 pt-4 text-sm">
        <div className="flex justify-between text-ink-300">
          <dt>Base fare</dt>
          <dd>{formatMoney(baseFare)}</dd>
        </div>
        <div className="flex justify-between text-ink-300">
          <dt>
            Distance ({formatDistance(distanceKm)} × {formatMoney(perKmRate)})
          </dt>
          <dd>{formatMoney(distanceFare)}</dd>
        </div>
        {minimumApplied && (
          <div className="flex justify-between text-brand-300">
            <dt>Minimum fare applied</dt>
            <dd>{formatMoney(minimumFare)}</dd>
          </div>
        )}
      </dl>
      <p className="mt-3 text-xs text-ink-400">Pay in cash to your driver at the end of the trip.</p>
    </div>
  );
}
