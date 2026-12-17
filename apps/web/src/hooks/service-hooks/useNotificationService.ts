import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { MarkNotificationsReadModel, NotificationFilterParams } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const NOTIFICATION_LIST_KEY = 'NotificationService.getAll';
export const NOTIFICATION_COUNT_KEY = 'NotificationService.getUnreadCount';

/** The socket pushes every new notification and RealtimeProvider invalidates this key, so
 *  the badge normally updates the instant a row is written. The poll stays as the fallback
 *  for a browser whose socket is down, or a deployment with no socket server at all; a
 *  minute is cheap enough to leave on permanently. */
const UNREAD_POLL_MS = 60_000;

const useGetAllNotifications = (params?: NotificationFilterParams, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: [NOTIFICATION_LIST_KEY, params],
    queryFn: () => unitOfService.NotificationService.getAll(params),
    enabled,
  });
};

const useGetUnreadNotificationCount = (enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: [NOTIFICATION_COUNT_KEY],
    queryFn: () => unitOfService.NotificationService.getUnreadCount(),
    enabled,
    refetchInterval: enabled ? UNREAD_POLL_MS : false,
    refetchOnWindowFocus: true,
  });
};

const useMarkNotificationsRead = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (model: MarkNotificationsReadModel) => unitOfService.NotificationService.markRead(model),
    onSettled: (response) => {
      if (response && response.status === 200) {
        queryClient.invalidateQueries({ queryKey: [NOTIFICATION_LIST_KEY] });
        queryClient.invalidateQueries({ queryKey: [NOTIFICATION_COUNT_KEY] });
      }
    },
    onError: (error) => error,
  });
};

const useDeleteNotification = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => unitOfService.NotificationService.delete(id),
    onSettled: (response) => {
      if (response && response.status === 200) {
        queryClient.invalidateQueries({ queryKey: [NOTIFICATION_LIST_KEY] });
        queryClient.invalidateQueries({ queryKey: [NOTIFICATION_COUNT_KEY] });
      }
    },
    onError: (error) => error,
  });
};

export { useDeleteNotification, useGetAllNotifications, useGetUnreadNotificationCount, useMarkNotificationsRead };
