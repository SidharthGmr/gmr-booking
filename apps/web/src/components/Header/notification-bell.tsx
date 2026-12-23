'use client';

import { NotificationPanel } from '@/components/features/notifications/notification-panel';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useGetUnreadNotificationCount } from '@/hooks/service-hooks/useNotificationService';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { useLocale } from '@/i18n/locale-provider';
import { cn } from '@/lib/utils';
import { Bell } from 'lucide-react';
import { useState } from 'react';

/**
 * The notification bell in the dashboard top bar: the badge, and the surface it opens.
 *
 * The badge polls for the unread count; the list itself is only fetched once the panel opens
 * (`NotificationPanel` mounts with it), so a signed-in user sitting on a page costs one small
 * request a minute and nothing else.
 *
 * It is a Popover, not a DropdownMenu. The panel holds a tab control and per-row buttons, and
 * a menu would impose menu semantics over all of it - arrow keys hijacked for roving focus,
 * typeahead swallowing letters, and every click closing the surface, which would make
 * "dismiss this row" shut the panel the reader was working in.
 */
export function NotificationBell() {
  const { currentUser } = useGetCurrentUser();
  const { t, formatNumber } = useLocale();
  const signedIn = !!currentUser;

  const [open, setOpen] = useState(false);

  const { data: countResponse } = useGetUnreadNotificationCount(signedIn);
  const unreadCount = countResponse?.data?.data?.unreadCount ?? 0;

  if (!signedIn) return null;

  const badge = unreadCount > 99 ? '99+' : formatNumber(unreadCount);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={
            unreadCount === 0
              ? t('notifications.badgeTitleNone')
              : unreadCount === 1
                ? t('notifications.badgeTitleOne')
                : t('notifications.badgeTitle', { count: unreadCount })
          }
          aria-label={unreadCount > 0 ? t('notifications.ariaLabelUnread', { count: unreadCount }) : t('notifications.ariaLabel')}
          className={cn(
            'relative flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            open ? 'bg-primary/20 text-primary' : 'bg-primary/10 text-primary hover:bg-primary/20'
          )}
        >
          {/* Swings only while something is unread, only when the panel is shut, and only for
              readers who accept motion - a bell ringing at the panel they already opened is
              just noise. */}
          <Bell className={cn('h-[18px] w-[18px]', unreadCount > 0 && !open && 'origin-top motion-safe:animate-bell-ring')} />

          {unreadCount > 0 && (
            <span
              className={cn(
                // The ring is the header pill's own colour, so the badge sits on the bell
                // rather than smudging into the button behind it.
                'absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1',
                'text-[10px] font-bold leading-none text-destructive-foreground ring-2 ring-background'
              )}
            >
              {badge}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        collisionPadding={12}
        className="flex max-h-[min(36rem,var(--radix-popover-content-available-height,36rem))] w-[calc(100vw-1.5rem)] max-w-[25rem] flex-col overflow-hidden rounded-2xl border-border/70 p-0 shadow-2xl shadow-foreground/[0.08] sm:w-[25rem]"
      >
        <NotificationPanel unreadCount={unreadCount} onNavigate={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
