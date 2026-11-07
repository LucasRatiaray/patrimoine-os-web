import type { Tenant, TenantInput } from '../types/tenant';
import { apiClient } from './apiClient';

export async function fetchTenants(search?: string): Promise<Tenant[]> {
  const response = await apiClient.get<Tenant[]>('/tenants', {
    params: search ? { search } : undefined,
  });
  return response.data;
}

export async function createTenant(input: TenantInput): Promise<Tenant> {
  const response = await apiClient.post<Tenant>('/tenants', input);
  return response.data;
}

export async function updateTenant(id: string, input: Partial<TenantInput>): Promise<Tenant> {
  const response = await apiClient.put<Tenant>(`/tenants/${id}`, input);
  return response.data;
}

export async function deleteTenant(id: string): Promise<void> {
  await apiClient.delete(`/tenants/${id}`);
}
