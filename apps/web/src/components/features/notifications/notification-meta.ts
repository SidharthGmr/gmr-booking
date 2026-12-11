'use client';

import { useLocale } from '@/i18n/locale-provider';
import { NotificationType, NotificationTypeEnum } from '@cms/types';
import { BadgeCheck, Bell, Banknote, CalendarCheck, CalendarX, CarFront, CarTaxiFront, CircleCheckBig, FileText, Home, Inbox, MailPlus, MapPin, Navigation, Newspaper, Star, UserPlus } from 'lucide-react';
import { useCallback } from 'react';

/**
 * How a notification looks, in one place. The header bell and the notifications page both read
 * from here so a type never shows one icon in the panel and another on the page.
 */

export const NOTIFICATION_ICONS: Record<NotificationType, React.ElementType> = {
  [NotificationTypeEnum.UserRegistered]: UserPlus,
  [NotificationTypeEnum.ContactMessageReceived]: Inbox,
  [NotificationTypeEnum.SubscriberAdded]: MailPlus,
  [NotificationTypeEnum.PagePublished]: FileText,
  [NotificationTypeEnum.PostPublished]: Newspaper,
  [NotificationTypeEnum.BookingCreated]: CalendarCheck,
  [NotificationTypeEnum.BookingAssigned]: CarFront,
  [NotificationTypeEnum.BookingCancelled]: CalendarX,
  [NotificationTypeEnum.BookingCompleted]: CircleCheckBig,
  [NotificationTypeEnum.BookingAccepted]: CarFront,
  [NotificationTypeEnum.BookingArrived]: MapPin,
  [NotificationTypeEnum.BookingStarted]: Navigation,
  [NotificationTypeEnum.PaymentCollected]: Banknote,
  [NotificationTypeEnum.ReviewSubmitted]: Star,
  [NotificationTypeEnum.DriverVerified]: BadgeCheck,
  [NotificationTypeEnum.FleetReturningEmpty]: CarTaxiFront,
  [NotificationTypeEnum.FleetBackAtBase]: Home,
};

export const NOTIFICATION_TONES: Record<NotificationType, string> = {
  [NotificationTypeEnum.UserRegistered]: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  [NotificationTypeEnum.ContactMessageReceived]: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  [NotificationTypeEnum.SubscriberAdded]: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  [NotificationTypeEnum.PagePublished]: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  [NotificationTypeEnum.PostPublished]: 'bg-primary/10 text-primary',
  [NotificationTypeEnum.BookingCreated]: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  [NotificationTypeEnum.BookingAssigned]: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  [NotificationTypeEnum.BookingCancelled]: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  [NotificationTypeEnum.BookingCompleted]: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  [NotificationTypeEnum.BookingAccepted]: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  [NotificationTypeEnum.BookingArrived]: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
  [NotificationTypeEnum.BookingStarted]: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  [NotificationTypeEnum.PaymentCollected]: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  [NotificationTypeEnum.ReviewSubmitted]: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  [NotificationTypeEnum.DriverVerified]: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  [NotificationTypeEnum.FleetReturningEmpty]: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  [NotificationTypeEnum.FleetBackAtBase]: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};

export const notificationIcon = (type: NotificationType): React.ElementType => NOTIFICATION_ICONS[type] ?? Bell;

export const notificationTone = (type: NotificationType): string => NOTIFICATION_TONES[type] ?? 'bg-muted text-muted-foreground';

/**
 * "2 minutes ago" in the reader's language, falling back to a real date after a week - past
 * that point the exact day matters more than the distance.
 */
export function useRelativeTime() {
  const { t, formatDate } = useLocale();

  return useCallback(
    (value: Date | string): string => {
      const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
      if (seconds < 60) return t('time.justNow');
      const minutes = Math.round(seconds / 60);
      if (minutes < 60) return t('time.minutes', { count: minutes });
      const hours = Math.round(minutes / 60);
      if (hours < 24) return t('time.hours', { count: hours });
      const days = Math.round(hours / 24);
      if (days < 7) return t('time.days', { count: days });
      return formatDate(value);
    },
    [t, formatDate]
  );
}
