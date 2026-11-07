import { apiClient } from './apiClient';
import type { Landlord } from './pdfGenerator';
import type { RentPayment, RentReminder } from '../types/rent';
import type { PortalLease, PortalOverview } from '../types/tenantPortal';

/** Profil et baux du locataire connecté (fiches créées à son e-mail). */
export async function fetchPortalOverview(): Promise<PortalOverview> {
  const response = await apiClient.get<PortalOverview>('/tenant-portal/overview');
  return response.data;
}

export async function fetchMyRents(): Promise<RentPayment[]> {
  const response = await apiClient.get<RentPayment[]>('/tenant-portal/rents');
  return response.data;
}

export async function fetchMyReminders(): Promise<RentReminder[]> {
  const response = await apiClient.get<RentReminder[]>('/tenant-portal/reminders');
  return response.data;
}

/** Bailleur d'une échéance, d'après le bail correspondant. */
export function landlordOf(rent: RentPayment, leases: PortalLease[]): Landlord {
  const lease = leases.find((l) => l.leaseId === rent.leaseId) ?? leases[0];
  return { name: lease?.ownerName ?? '', email: lease?.ownerEmail ?? '' };
}
