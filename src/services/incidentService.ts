import { apiClient } from './apiClient';
import type {
  Incident,
  IncidentCategory,
  IncidentStatus,
  IncidentUrgency,
} from '../types/incident';

export interface CreateIncidentInput {
  /** Bail en cours concerné (le logement en découle côté API) */
  leaseId: string;
  title: string;
  category: IncidentCategory;
  urgency: IncidentUrgency;
  description: string;
}

/** Propriétaire : incidents de ses biens ; locataire : ses signalements. */
export async function fetchIncidents(): Promise<Incident[]> {
  const response = await apiClient.get<Incident[]>('/incidents');
  return response.data;
}

export async function createIncident(input: CreateIncidentInput): Promise<Incident> {
  const response = await apiClient.post<Incident>('/incidents', input);
  return response.data;
}

/**
 * Propriétaire : fait avancer l'incident. Locataire : peut seulement annuler un
 * signalement pas encore pris en charge. L'auteur est déduit du compte connecté.
 */
export async function updateIncidentStatus(
  incidentId: string,
  status: IncidentStatus,
  comment?: string,
): Promise<Incident> {
  const response = await apiClient.put<Incident>(`/incidents/${incidentId}/status`, {
    status,
    comment: comment || undefined,
  });
  return response.data;
}
