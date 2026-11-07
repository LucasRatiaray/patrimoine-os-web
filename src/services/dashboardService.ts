import { apiClient } from './apiClient';
import type { OwnerSummary } from '../types/dashboard';

export async function fetchOwnerSummary(): Promise<OwnerSummary> {
  const response = await apiClient.get<OwnerSummary>('/dashboard/owner/summary');
  return response.data;
}

/** Relance simple (e-mail) depuis une alerte du tableau de bord. */
export async function remindOverdueRent(rentId: string): Promise<void> {
  await apiClient.post(`/rents/${rentId}/reminders`, { type: 'simple' });
}
