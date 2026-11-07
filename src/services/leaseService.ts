import { apiClient } from './apiClient';

export interface CreateLeaseInput {
  propertyId: string;
  tenantId: string;
  monthlyRent: number;
  charges: number;
  deposit: number;
  leaseStart: string;
  leaseEnd?: string;
  leaseDuration: string;
}

export interface Lease {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  tenantId: string;
  tenantName: string;
  monthlyRent: number;
  charges: number;
  deposit: number;
  leaseStart: string;
  leaseEnd?: string;
  leaseDuration: string;
  status: 'active' | 'ended';
  terminatedAt?: string;
}

/** Signe le bail : côté API, le bien passe « occupé » aux conditions du bail. */
export async function createLease(input: CreateLeaseInput): Promise<Lease> {
  const response = await apiClient.post<Lease>('/leases', input);
  return response.data;
}

/** Résilie le bail : le bien redevient libre. `endDate` au format AAAA-MM-JJ. */
export async function terminateLease(leaseId: string, endDate: string): Promise<Lease> {
  const response = await apiClient.post<Lease>(`/leases/${leaseId}/terminate`, { endDate });
  return response.data;
}
