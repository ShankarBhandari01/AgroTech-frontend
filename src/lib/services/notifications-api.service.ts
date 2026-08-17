import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import {
  ApiResponse,
  MarkedCountResponse,
  NotificationItem,
  UnreadCountResponse,
} from "@/types";

/**
 * The signed-in user's notification inbox.
 *
 * Its own service rather than more methods on DashboardApiService: an inbox belongs to a person,
 * not to the admin dashboard, and every route here is scoped by the caller's token rather than by
 * a tenant header.
 */
export class NotificationsApiService {
  constructor(private readonly httpClient: HttpClient) {}

  async list(params: { unreadOnly?: boolean; page?: number; limit?: number } = {}): Promise<{
    data: NotificationItem[];
    page: number;
    limit: number;
    total: number;
  }> {
    try {
      const query = new URLSearchParams();
      if (params.unreadOnly) query.set("unreadOnly", "true");
      query.set("page", String(params.page ?? 1));
      query.set("limit", String(params.limit ?? 20));

      const res = await this.httpClient.get<
        ApiResponse<{ data: NotificationItem[]; page: number; limit: number; total: number }, unknown>
      >(`/notifications?${query.toString()}`);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async unreadCount(): Promise<number> {
    try {
      const res = await this.httpClient.get<ApiResponse<UnreadCountResponse, unknown>>(
        "/notifications/unread-count",
      );
      return res.data.data.count;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async markRead(id: string): Promise<NotificationItem> {
    try {
      const res = await this.httpClient.patch<ApiResponse<NotificationItem, unknown>>(
        `/notifications/${id}/read`,
        {},
      );
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async markAllRead(): Promise<number> {
    try {
      const res = await this.httpClient.patch<ApiResponse<MarkedCountResponse, unknown>>(
        "/notifications/read-all",
        {},
      );
      return res.data.data.marked;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async dismiss(id: string): Promise<void> {
    try {
      await this.httpClient.delete<ApiResponse<null, unknown>>(`/notifications/${id}`);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }
}
