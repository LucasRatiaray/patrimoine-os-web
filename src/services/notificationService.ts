import { apiClient } from './apiClient';

export type NotificationType = 'incident' | 'rent' | 'application';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  target: Record<string, string>;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationList {
  items: AppNotification[];
  unreadCount: number;
}

export async function fetchNotifications(limit = 20): Promise<NotificationList> {
  const response = await apiClient.get<NotificationList>('/notifications', { params: { limit } });
  return response.data;
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const response = await apiClient.get<{ count: number }>('/notifications/unread-count');
  return response.data.count;
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiClient.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.post('/notifications/read-all');
}
