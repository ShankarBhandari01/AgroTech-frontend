import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getNotificationsApiService } from "@/lib/services";
import { NotificationItem } from "@/types";
import { QueryConfig } from "../types";
import { queryKeys } from "../query-keys";

interface NotificationPage {
  data: NotificationItem[];
  page: number;
  limit: number;
  total: number;
}

export function useNotificationsQuery(
  params: { unreadOnly?: boolean; page?: number; limit?: number } = {},
  config?: QueryConfig<NotificationPage, Error>,
) {
  const { unreadOnly = false, page = 1, limit = 20 } = params;
  return useQuery<NotificationPage, Error>({
    queryKey: queryKeys.notifications.list(unreadOnly, page),
    queryFn: async () => getNotificationsApiService().list({ unreadOnly, page, limit }),
    ...config,
  });
}

/**
 * The badge. Polled on a slow interval as a floor under the socket: the socket pushes the common
 * case within a second, but a dropped connection must not leave the badge stale until the next
 * navigation. Sixty seconds is cheap — the query is one indexed COUNT.
 */
export function useUnreadCountQuery(config?: QueryConfig<number, Error>) {
  return useQuery<number, Error>({
    queryKey: queryKeys.notifications.unreadCount(),
    queryFn: async () => getNotificationsApiService().unreadCount(),
    refetchInterval: 60_000,
    staleTime: 30_000,
    ...config,
  });
}

/**
 * All three mutations invalidate `notifications.all` rather than patching the cache.
 *
 * Deliberate: the list and the badge are two queries over the same rows, and hand-patching both
 * is how they drift apart. Refetching costs one small request and cannot disagree with the server.
 */
function useInvalidateNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
}

export function useMarkNotificationReadMutation() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: async (id: string) => getNotificationsApiService().markRead(id),
    onSuccess: invalidate,
  });
}

export function useMarkAllNotificationsReadMutation() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: async () => getNotificationsApiService().markAllRead(),
    onSuccess: invalidate,
  });
}

export function useDismissNotificationMutation() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: async (id: string) => getNotificationsApiService().dismiss(id),
    onSuccess: invalidate,
  });
}
