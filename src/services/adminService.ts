import { apiClient } from './apiClient';
import type { AdminOverview, AdminUser, AdminUserPage, AdminUserQuery } from '../types/admin';

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const response = await apiClient.get<AdminOverview>('/admin/overview');
  return response.data;
}

export async function fetchAdminUsers(query: AdminUserQuery = {}): Promise<AdminUserPage> {
  const params = Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== ''),
  );
  const response = await apiClient.get<AdminUserPage>('/admin/users', { params });
  return response.data;
}

export async function setAdminUserStatus(
  userId: string,
  status: 'active' | 'suspended',
): Promise<AdminUser> {
  const response = await apiClient.patch<AdminUser>(`/admin/users/${userId}/status`, { status });
  return response.data;
}

export async function unlockAdminUser(userId: string): Promise<AdminUser> {
  const response = await apiClient.post<AdminUser>(`/admin/users/${userId}/unlock`);
  return response.data;
}
