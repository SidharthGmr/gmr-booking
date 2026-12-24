'use client';

import { Badge, Card, CardHeader, EmptyState, ErrorState, LoadingState } from '@/components/taxi/ui';
import { useReturningEmpty } from '@/hooks/service-hooks/useFleetService';
import { ReturningEmptyDto } from '@cms/types';
import { formatDistanceToNow } from 'date-fns';
import { ArrowRight, CarFront, MapPin, Phone, Undo2 } from 'lucide-react';

/**
 * The shared empty-cab board: every cab in the station that dropped a one-way customer
 * and is driving home with no passenger, visible to every signed-in person - fleet
 * owners, the office, editors, riders and drivers alike.
 *
 * Deliberately read-only. The desk screens carry the actions (book the return, mark it
 * back at base), and those stay with whoever owns the car; this page only answers the
 * question everyone is allowed to ask - "is a cab coming back empty right now?"
 */
export default function EmptyCabsScreen() {
  const board = useReturningEmpty();
  const items = board.data ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-ink-900">
            <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning/20 text-brand-800">
              <Undo2 className="h-5 w-5" />
            </span>
            Empty cabs
          </h1>
          <p className="mt-1 text-sm text-ink-600">Cars that dropped a one-way customer and are heading back to the station with no passenger.</p>
        </div>
        <Badge tone={items.length ? 'amber' : 'neutral'} dot pulse={items.length > 0}>
          {items.length ? `${items.length} returning now` : 'None right now'}
        </Badge>
      </div>

      {board.isLoading ? (
        <Card>
          <LoadingState label="Checking the road" />
        </Card>
      ) : board.isError ? (
        <Card>
          <ErrorState body="The board could not be loaded. Check your connection and try again." onRetry={() => board.refetch()} />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title="No cabs returning empty"
            body="When a car drops a one-way customer and starts back, it appears here for everyone to see."
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <EmptyCabCard key={item.bookingId} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyCabCard({ item }: { item: ReturningEmptyDto }) {
  return (
    <Card className="overflow-hidden !p-0">
      <CardHeader
        className="border-b border-ink-100 bg-ink-50/60"
        title={
          <span className="flex items-center gap-2 text-sm">
            <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-lg bg-warning/20 text-brand-800">
              <CarFront className="h-4 w-4" />
            </span>
            <span className="font-mono tracking-wide">{item.registrationNumber}</span>
          </span>
        }
        action={
          item.returnBookingReference ? (
            <Badge tone="green">Return booked</Badge>
          ) : (
            <Badge tone="amber" dot pulse>
              Empty
            </Badge>
          )
        }
      />
      <div className="space-y-2.5 px-5 py-4 text-sm">
        <p className="flex items-start gap-2 text-ink-700">
          <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
          <span className="min-w-0">
            <span className="block truncate" title={item.emptyAt}>
              {item.emptyAt}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-ink-500">
              <ArrowRight aria-hidden className="h-3 w-3" />
              <span className="truncate" title={item.returningTo}>
                returning to {item.returningTo}
              </span>
            </span>
          </span>
        </p>
        <p className="flex items-center gap-2 text-xs text-ink-600">
          <Phone aria-hidden className="h-3.5 w-3.5 text-ink-400" />
          {item.driverName} · {item.driverPhone}
        </p>
        <p className="text-xs text-ink-500">
          Dropped {formatDistanceToNow(new Date(item.droppedAt), { addSuffix: true })} · ref <span className="font-mono">{item.reference}</span>
        </p>
      </div>
    </Card>
  );
}
