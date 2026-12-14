import { Bell, CheckCheck, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminAlerts, useMarkAlertRead, useMarkAllAlertsRead } from '@/hooks/service-hooks/useFleetService';
import { cn, timeAgo } from '@/lib/utils';

/** Admin notification bell: polls for alerts, pops toasts for new ones, lists recent ones. */
export function AlertBell() {
  const router = useRouter();
  const { data } = useAdminAlerts(true);
  const markRead = useMarkAlertRead();
  const markAll = useMarkAllAlertsRead();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClickAway = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickAway);
    return () => document.removeEventListener('mousedown', onClickAway);
  }, [open]);

  const unread = data?.unreadCount ?? 0;
  const items = data?.items ?? [];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-xl p-2 text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
        aria-label={unread ? `${unread} unread alerts` : 'Alerts'}
        title="Alerts"
      >
        <Bell className={cn('h-5 w-5', unread > 0 && 'text-amber-600')} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-lift">
          <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
            <p className="text-sm font-semibold text-ink-900">Alerts</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                className="flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-ink-900"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-500">No alerts yet. You’ll be told here when a car is returning empty.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-ink-50 overflow-y-auto">
              {items.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!a.readAt) markRead.mutate(a.id);
                      setOpen(false);
                      router.push('/admin/fleet/bookings');
                    }}
                    className={cn('flex w-full gap-3 px-4 py-3 text-left transition hover:bg-ink-50', !a.readAt && 'bg-amber-50/60')}
                  >
                    <span className={cn('mt-0.5 rounded-lg p-1.5', a.readAt ? 'bg-ink-100 text-ink-400' : 'bg-amber-100 text-amber-700')}>
                      <Undo2 className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-sm', a.readAt ? 'text-ink-600' : 'font-semibold text-ink-900')}>{a.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-ink-500">{a.message}</span>
                      <span className="mt-1 block text-[11px] text-ink-400">{timeAgo(a.createdAt)}</span>
                    </span>
                    {!a.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-red-500" aria-label="Unread" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
