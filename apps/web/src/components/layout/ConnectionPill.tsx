'use client';

import { useRealtime } from '@/context/realtime';
import { cn } from '@/lib/utils';

/**
 * Says whether updates are arriving live.
 *
 * Shown only while the socket is *down*, because that is the state worth
 * knowing about: rides still update, just on a slower refresh, and a rider
 * waiting on a driver deserves to know which one they are looking at.
 */
export function ConnectionPill({ className }: { className?: string }) {
  const { isConnected } = useRealtime();
  if (isConnected) return null;

  return (
    <span
      className={cn(
        'hidden items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 sm:inline-flex',
        className,
      )}
      title="Live updates are unavailable — this page is refreshing on a timer instead."
    >
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Reconnecting
    </span>
  );
}
