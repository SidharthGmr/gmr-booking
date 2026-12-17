'use client';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { BookingSummaryDto } from '@cms/types';
import { CalendarClock, CircleDollarSign, Clock, Loader2 } from 'lucide-react';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

interface SummaryStripProps {
  summary?: BookingSummaryDto;
  loading?: boolean;
}

/**
 * The four numbers a dispatcher opens the page for. Deliberately not every status count -
 * a strip of seven badges is a legend, not a dashboard.
 */
export default function BookingSummaryStrip({ summary, loading }: SummaryStripProps) {
  const tiles = [
    {
      label: "Today's pickups",
      value: summary ? String(summary.today) : '—',
      icon: CalendarClock,
      tone: 'text-sky-600 dark:text-sky-400',
      soft: 'bg-sky-500/10',
    },
    {
      label: 'Upcoming',
      value: summary ? String(summary.upcoming) : '—',
      icon: Clock,
      tone: 'text-indigo-600 dark:text-indigo-400',
      soft: 'bg-indigo-500/10',
    },
    {
      label: 'Awaiting a driver',
      value: summary ? String(summary.pending + summary.confirmed) : '—',
      icon: Loader2,
      tone: 'text-amber-600 dark:text-amber-400',
      soft: 'bg-amber-500/10',
    },
    {
      label: 'Outstanding',
      value: summary ? currency.format(summary.outstandingAmount) : '—',
      icon: CircleDollarSign,
      tone: 'text-emerald-600 dark:text-emerald-400',
      soft: 'bg-emerald-500/10',
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {tiles.map((tile) => (
        <Card key={tile.label} className="flex items-center gap-3 p-4">
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', tile.soft, tile.tone)}>
            <tile.icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{tile.label}</p>
            {loading ? <Skeleton className="mt-1 h-6 w-16" /> : <p className="truncate text-xl font-bold tabular-nums">{tile.value}</p>}
          </div>
        </Card>
      ))}
    </div>
  );
}
