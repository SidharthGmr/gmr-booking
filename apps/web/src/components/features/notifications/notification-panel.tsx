'use client';

import { notificationIcon, notificationTone, useRelativeTime } from '@/components/features/notifications/notification-meta';
import { Skeleton } from '@/components/ui/skeleton';
import { useDeleteNotification, useGetAllNotifications, useMarkNotificationsRead } from '@/hooks/service-hooks/useNotificationService';
import { useLocale } from '@/i18n/locale-provider';
import { cn } from '@/lib/utils';
import type { NotificationDto, NotificationFilterParams } from '@cms/types';
import { ArrowRight, BellOff, Check, CheckCheck, ChevronRight, Inbox, Loader2, RefreshCw, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

/**
 * The notification box: everything inside the bell's popover.
 *
 * It is its own component because it is a surface, not a menu - it holds a filter, per-row
 * controls and a scroll region, none of which belong to the button that opens it. The bell
 * owns the badge and the open state; this owns what the panel shows.
 *
 * Three decisions worth keeping:
 *
 *  - **Unread is a real query, not a client-side filter.** The API takes `isRead`, so the
 *    Unread tab asks the server for unread rows. Filtering the fetched page locally would
 *    show "3 unread" out of the ten rows that happened to come back, which is a lie as soon
 *    as there are more than ten.
 *  - **One unread signal, not three.** The old panel marked an unread row with a tinted
 *    background *and* a dot *and* bold text. Here it is a single accent rail down the left
 *    edge, with the title in a heavier weight - enough to scan, quiet enough to read.
 *  - **The row's top-right corner is reserved space.** The per-row controls live there and
 *    fade in on hover, but the title is padded clear of them whether they are showing or
 *    not. Revealing a control must never reflow or cover the text it belongs to.
 */

const PANEL_SIZE = 10;

type Tab = 'all' | 'unread';

/** Day buckets, so a column of "21h ago" becomes something you can actually scan. */
type Bucket = 'today' | 'yesterday' | 'earlier';

const BUCKET_ORDER: readonly Bucket[] = ['today', 'yesterday', 'earlier'];

/**
 * Which day a notification belongs to, by the reader's own calendar.
 *
 * Built from Y/M/D rather than by subtracting 24 hours: on the days either side of a clock
 * change a day is not 86,400,000 ms long, and "yesterday" would quietly slide an hour.
 */
function bucketOf(value: Date | string): Bucket {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
  const at = new Date(value).getTime();

  if (at >= startOfToday) return 'today';
  if (at >= startOfYesterday) return 'yesterday';
  return 'earlier';
}

export function NotificationPanel({ unreadCount, onNavigate }: { unreadCount: number; onNavigate: () => void }) {
  const { t, formatNumber } = useLocale();
  const relativeTime = useRelativeTime();
  const router = useRouter();

  const [tab, setTab] = useState<Tab>('all');

  /** Rows the reader has dismissed, hidden at once rather than after the refetch lands. */
  const [dismissed, setDismissed] = useState<ReadonlySet<number>>(new Set());

  const params: NotificationFilterParams = { recordPerPage: PANEL_SIZE, ...(tab === 'unread' ? { isRead: false } : {}) };
  const { data, isLoading, isError, refetch, isFetching } = useGetAllNotifications(params);
  const markRead = useMarkNotificationsRead();
  const removeNotification = useDeleteNotification();

  const notifications = useMemo(() => {
    const rows = (data?.data?.data?.data ?? []) as NotificationDto[];
    return rows.filter((row) => !dismissed.has(row.id));
  }, [data, dismissed]);

  /** Grouped in place: the API already returns newest first, so the buckets come out in order. */
  const groups = useMemo(() => {
    const byBucket = new Map<Bucket, NotificationDto[]>();
    for (const notification of notifications) {
      const bucket = bucketOf(notification.createdAt);
      const existing = byBucket.get(bucket);
      if (existing) existing.push(notification);
      else byBucket.set(bucket, [notification]);
    }
    return BUCKET_ORDER.filter((bucket) => byBucket.has(bucket)).map((bucket) => ({ bucket, rows: byBucket.get(bucket)! }));
  }, [notifications]);

  const openNotification = (notification: NotificationDto) => {
    if (!notification.isRead) markRead.mutate({ ids: [notification.id] });
    onNavigate();
    if (notification.link) router.push(notification.link);
  };

  const dismiss = (id: number) => {
    setDismissed((previous) => new Set(previous).add(id));
    removeNotification.mutate(id, {
      // A delete that failed must not leave the row hidden - the reader would believe it
      // was gone, and find it again on the next load with no idea why.
      onSettled: (response) => {
        if (response && response.status === 200) return;
        setDismissed((previous) => {
          const next = new Set(previous);
          next.delete(id);
          return next;
        });
      },
    });
  };

  return (
    <div className="flex max-h-full flex-col">
      {/* ----------------------------------------------------------------- header */}
      <div className="shrink-0 border-b border-border/60 bg-gradient-to-b from-muted/40 to-transparent px-4 pb-3 pt-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-[15px] font-bold tracking-tight">{t('notifications.title')}</h2>
            {unreadCount > 0 && (
              <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold leading-5 text-primary">
                {unreadCount > 99 ? '99+' : formatNumber(unreadCount)}
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markRead.mutate({})}
              disabled={markRead.isPending}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              {markRead.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
              {t('notifications.markAllRead')}
            </button>
          )}
        </div>

        {/* The two tabs are two different questions - "what happened" and "what still needs
            me" - so they are a segmented control, not a checkbox tucked in a corner. */}
        <div role="tablist" aria-label={t('notifications.title')} className="mt-3 inline-flex items-center gap-1 rounded-full bg-muted/80 p-1">
          {(['all', 'unread'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              data-active={tab === value}
              className="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted-foreground transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[active=true]:bg-background data-[active=true]:text-foreground data-[active=true]:shadow-sm"
            >
              {t(`notifications.filter.${value}`)}
              {value === 'unread' && unreadCount > 0 && (
                <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-bold leading-4 text-primary">
                  {unreadCount > 99 ? '99+' : formatNumber(unreadCount)}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------------------------- body */}
      {isLoading ? (
        <LoadingRows />
      ) : isError ? (
        <div className="px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <RefreshCw className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm font-semibold">{t('notifications.loadFailed')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('notifications.loadFailedHint')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-bold text-background transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            {isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {t('notifications.retry')}
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState tab={tab} />
      ) : (
        <div className="relative">
          <div
            className="overflow-y-auto overscroll-contain"
            // An inline style, not an arbitrary class: Tailwind quietly declines to emit this
            // one (the `calc` inside `min()` defeats its underscore-to-space handling), and a
            // class that silently produces no CSS is worse than no class.
            style={{ maxHeight: 'min(26rem, calc(var(--radix-popover-content-available-height, 36rem) - 10rem))' }}
          >
            {groups.map(({ bucket, rows }) => (
              <section key={bucket}>
                <h3 className="sticky top-0 z-10 bg-popover/90 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 backdrop-blur-sm">
                  {t(`notifications.group.${bucket}`)}
                </h3>
                <ul>
                  {rows.map((notification) => (
                    <NotificationRow
                      key={notification.id}
                      notification={notification}
                      time={relativeTime(notification.createdAt)}
                      onOpen={() => openNotification(notification)}
                      onMarkRead={() => markRead.mutate({ ids: [notification.id] })}
                      onDismiss={() => dismiss(notification.id)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* Says "there is more below" without a scrollbar having to. */}
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-popover to-transparent" />
        </div>
      )}

      {/* ----------------------------------------------------------------- footer */}
      <Link
        href="/admin/notifications"
        onClick={onNavigate}
        className="group/all flex shrink-0 items-center justify-center gap-1.5 border-t border-border/60 px-4 py-3 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {t('notifications.viewAll')}
        <ArrowRight className="h-3.5 w-3.5 transition-transform motion-safe:group-hover/all:translate-x-0.5" />
      </Link>
    </div>
  );
}

/* -------------------------------------------------------------------------- row */

function NotificationRow({
  notification,
  time,
  onOpen,
  onMarkRead,
  onDismiss,
}: {
  notification: NotificationDto;
  time: string;
  onOpen: () => void;
  onMarkRead: () => void;
  onDismiss: () => void;
}) {
  const { t } = useLocale();
  const Icon = notificationIcon(notification.type);
  const unread = !notification.isRead;

  return (
    <li className="group/row relative border-b border-border/40 last:border-b-0">
      {/* The one unread signal: a rail, inset so it reads as a marker rather than a border. */}
      {unread && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-primary" />}

      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'flex w-full items-start gap-3 py-3 pl-4 pr-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
          unread ? 'bg-primary/[0.035] hover:bg-primary/[0.07]' : 'hover:bg-muted/50'
        )}
      >
        <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', notificationTone(notification.type))}>
          <Icon className="h-[18px] w-[18px]" />
        </span>

        <span className="min-w-0 flex-1">
          {/* `pr-16` is permanent, not hover-only: the controls fade in over this corner and
              text must never end up underneath them, nor jump sideways when they appear. */}
          <span
            className={cn(
              'block truncate pr-16 text-[13px] leading-tight',
              unread ? 'font-bold text-foreground' : 'font-semibold text-foreground/90'
            )}
          >
            {notification.title}
          </span>
          <span className="mt-1 block line-clamp-2 text-xs leading-snug text-muted-foreground">{notification.message}</span>
          <span className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-muted-foreground/70">
            {time}
            {notification.link && <ChevronRight aria-hidden className="h-3 w-3 opacity-0 transition-opacity group-hover/row:opacity-100" />}
          </span>
        </span>
      </button>

      {/* Hidden until the row is hovered or something inside takes focus - but always there
          for touch, where there is no hover to reveal them with. */}
      <div className="absolute right-2 top-2 flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/row:opacity-100 max-sm:opacity-100">
        {unread && (
          <RowAction label={t('notifications.markRead')} onClick={onMarkRead}>
            <Check className="h-3.5 w-3.5" />
          </RowAction>
        )}
        <RowAction label={t('common.dismiss')} onClick={onDismiss}>
          <X className="h-3.5 w-3.5" />
        </RowAction>
      </div>
    </li>
  );
}

function RowAction({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-7 w-7 items-center justify-center rounded-lg bg-background/80 text-muted-foreground shadow-sm ring-1 ring-border/60 backdrop-blur transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}

/* ----------------------------------------------------------------------- states */

function LoadingRows() {
  return (
    <div className="space-y-4 p-4" aria-busy="true">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex gap-3">
          <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2 pt-0.5">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Two empty states, not one.
 *
 * An inbox with nothing in it and an inbox you have finished reading are different results,
 * and telling someone "nothing here yet" when they have a hundred read notifications behind
 * the other tab is simply wrong.
 */
function EmptyState({ tab }: { tab: Tab }) {
  const { t } = useLocale();
  const caughtUp = tab === 'unread';

  return (
    <div className="px-6 py-12 text-center">
      <span
        className={cn(
          'mx-auto flex h-12 w-12 items-center justify-center rounded-2xl',
          caughtUp ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-muted text-muted-foreground'
        )}
      >
        {caughtUp ? <BellOff className="h-5 w-5" /> : <Inbox className="h-5 w-5" />}
      </span>
      <p className="mt-3 text-sm font-semibold">{t(caughtUp ? 'notifications.emptyUnreadTitle' : 'notifications.emptyTitle')}</p>
      <p className="mx-auto mt-1 max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
        {t(caughtUp ? 'notifications.emptyUnreadHint' : 'notifications.emptyHint')}
      </p>
    </div>
  );
}
