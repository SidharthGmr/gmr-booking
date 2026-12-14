import type { ReactNode } from 'react';

/**
 * Lightweight single-series charts (no chart library). One hue, thin marks,
 * rounded data-ends on the baseline, a hover tooltip per mark, and a visually-hidden
 * table so screen readers get the numbers too.
 */

interface ColumnDatum {
  key: string;
  label: string;
  value: number;
  tooltip: ReactNode;
}

export function ColumnChart({ data, height = 180, caption }: { data: ColumnDatum[]; height?: number; caption: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure>
      <div className="relative" style={{ height }}>
        {/* Recessive gridlines */}
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <div key={f} className="absolute inset-x-0 border-t border-dashed border-ink-100" style={{ bottom: `${f * 100}%` }} />
        ))}
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {data.map((d) => (
            <div key={d.key} className="group relative flex h-full flex-1 items-end justify-center">
              <div
                className="w-full max-w-[36px] rounded-t-[4px] bg-brand-400 transition-colors group-hover:bg-brand-600"
                style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 3 : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full z-10 mb-2 hidden whitespace-nowrap rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs text-white shadow-lift group-hover:block">
                {d.tooltip}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex gap-[2px] text-center text-[11px] text-ink-500">
        {data.map((d, i) => (
          <span key={d.key} className="flex-1 truncate">
            {data.length > 10 && i % Math.ceil(data.length / 7) !== 0 ? '' : d.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th>{d.label}</th>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function BarList({ data }: { data: { label: string; value: number; display?: string }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="group" title={`${d.label}: ${d.display ?? d.value}`}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-ink-600">{d.label}</span>
            <span className="font-semibold text-ink-900">{d.display ?? d.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-100">
            <div
              className="h-full rounded-full bg-ink-800 transition-colors group-hover:bg-ink-600"
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
