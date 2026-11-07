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

/** Limites appliquées par l'API, vérifiées aussi avant l'envoi. */
export const ATTACHMENT_LIMITS = {
  maxBytes: 5 * 1024 * 1024,
  perUpload: 5,
  perIncident: 10,
  accept: 'image/jpeg,image/png,image/webp,application/pdf',
} as const;

const ACCEPTED_TYPES: readonly string[] = ATTACHMENT_LIMITS.accept.split(',');

/** Message d'erreur si les fichiers choisis ne respectent pas les limites, sinon `null`. */
export function validateAttachments(files: File[], alreadyAttached = 0): string | null {
  if (files.length > ATTACHMENT_LIMITS.perUpload) {
    return `${ATTACHMENT_LIMITS.perUpload} fichiers maximum par envoi.`;
  }
  if (alreadyAttached + files.length > ATTACHMENT_LIMITS.perIncident) {
    return `${ATTACHMENT_LIMITS.perIncident} pièces jointes maximum par incident.`;
  }
  const wrongType = files.find((file) => !ACCEPTED_TYPES.includes(file.type));
  if (wrongType) {
    return `« ${wrongType.name} » n'est ni une image (JPEG, PNG, WebP) ni un PDF.`;
  }
  const tooBig = files.find((file) => file.size > ATTACHMENT_LIMITS.maxBytes);
  if (tooBig) {
    return `« ${tooBig.name} » dépasse 5 Mo.`;
  }
  return null;
}

/** Joint des photos ou des PDF à un incident ouvert ; renvoie l'incident à jour. */
export async function uploadIncidentAttachments(
  incidentId: string,
  files: File[],
): Promise<Incident> {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));
  const response = await apiClient.post<Incident>(`/incidents/${incidentId}/attachments`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

/** Les pièces jointes exigent le jeton : on les récupère en blob plutôt que par lien direct. */
export async function fetchAttachmentBlob(url: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(url, { responseType: 'blob' });
  return response.data;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}
