import { apiClient } from './apiClient';
import type {
  FetchRentsParams,
  RecordableRentStatus,
  RentPayment,
  RentReminder,
  ReminderStatus,
  ReminderType,
} from '../types/rent';

/** Échéances générées par l'API à partir des baux. */
export async function fetchRents(params: FetchRentsParams = {}): Promise<RentPayment[]> {
  const response = await apiClient.get<RentPayment[]>('/rents', { params });
  return response.data;
}

/** « payé » enregistre le paiement ; « en retard » / « impayé » l'annulent. */
export async function updateRentStatus(
  paymentId: string,
  status: RecordableRentStatus,
  paymentDetails?: {
    amountPaid?: number;
    paymentMethod?: string;
    paymentDate?: string;
    comment?: string;
  },
): Promise<RentPayment> {
  const response = await apiClient.put<RentPayment>(`/rents/${paymentId}/status`, {
    status,
    ...(status === 'payé' ? paymentDetails : {}),
  });
  return response.data;
}

export async function fetchReminders(rentId: string): Promise<RentReminder[]> {
  const response = await apiClient.get<RentReminder[]>(`/rents/${rentId}/reminders`);
  return response.data;
}

/** Envoie la relance par e-mail au locataire (date et statut fixés par l'API). */
export async function createReminder(rentId: string, type: ReminderType): Promise<RentReminder> {
  const response = await apiClient.post<RentReminder>(`/rents/${rentId}/reminders`, { type });
  return response.data;
}

export async function updateReminderStatus(
  id: string,
  status: ReminderStatus,
): Promise<RentReminder> {
  const response = await apiClient.put<RentReminder>(`/reminders/${id}/status`, { status });
  return response.data;
}
