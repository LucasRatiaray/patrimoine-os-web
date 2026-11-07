export type IncidentCategory = 'plomberie' | 'électricité' | 'chauffage' | 'serrurerie' | 'autre';
export type IncidentUrgency = 'faible' | 'moyenne' | 'haute' | 'critique';
export type IncidentStatus = 'nouveau' | 'en_cours' | 'résolu' | 'annulé';

export interface IncidentAttachment {
  id: string;
  name: string;
  mimeType: string;
  /** Taille en octets */
  size: number;
  uploadedBy: string;
  createdAt: string;
  /** Chemin de téléchargement relatif à l'API (jeton requis) */
  url: string;
}

export interface IncidentTimelineEvent {
  id: string;
  date: string;
  status: IncidentStatus;
  comment: string;
  updatedBy: string;
}

export interface Incident {
  id: string;
  tenantId: string;
  tenantName: string;
  propertyId: string;
  propertyName: string;
  title: string;
  category: IncidentCategory;
  urgency: IncidentUrgency;
  description: string;
  status: IncidentStatus;
  createdAt: string;
  attachments: IncidentAttachment[];
  timeline: IncidentTimelineEvent[];
}
