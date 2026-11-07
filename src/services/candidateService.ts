import { apiClient } from './apiClient';
import { ATTACHMENT_LIMITS, fetchAttachmentBlob } from './incidentService';
import type {
  CandidateApplication,
  CandidateDocument,
  CandidateDocumentCategory,
  Listing,
} from '../types/candidate';

export const DOCUMENT_CATEGORIES: readonly CandidateDocumentCategory[] = [
  'identity',
  'residence',
  'professional',
  'tax',
];

export const REQUIRED_DOCUMENTS: readonly CandidateDocumentCategory[] = ['identity', 'residence'];

export interface SubmitApplicationInput {
  propertyId: string;
  occupation: string;
  monthlyIncome: number;
  comment?: string;
}

/** Candidat : annonces ouvertes (biens libres publiés). */
export async function fetchListings(): Promise<Listing[]> {
  const response = await apiClient.get<Listing[]>('/listings');
  return response.data;
}

/** Propriétaire : dossiers reçus sur ses biens ; candidat : ses dossiers. */
export async function fetchApplications(): Promise<CandidateApplication[]> {
  const response = await apiClient.get<CandidateApplication[]>('/applications');
  return response.data;
}

/** Dépose le dossier et ses justificatifs en une seule requête. */
export async function submitApplication(
  input: SubmitApplicationInput,
  documents: Partial<Record<CandidateDocumentCategory, File>>,
): Promise<CandidateApplication> {
  const form = new FormData();
  form.append('propertyId', input.propertyId);
  form.append('occupation', input.occupation);
  form.append('monthlyIncome', String(input.monthlyIncome));
  if (input.comment) form.append('comment', input.comment);
  for (const category of DOCUMENT_CATEGORIES) {
    const file = documents[category];
    if (file) form.append(category, file);
  }

  const response = await apiClient.post<CandidateApplication>('/applications', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

/** Propriétaire : accepte ou refuse ; candidat : retire son dossier. */
export async function updateApplicationStatus(
  applicationId: string,
  status: 'accepted' | 'rejected' | 'withdrawn',
): Promise<CandidateApplication> {
  const response = await apiClient.put<CandidateApplication>(
    `/applications/${applicationId}/status`,
    { status },
  );
  return response.data;
}

/** Télécharge un justificatif (le jeton est requis : pas de lien direct). */
export async function downloadApplicationDocument(document: CandidateDocument): Promise<void> {
  const blob = await fetchAttachmentBlob(document.url);
  const objectUrl = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = objectUrl;
  link.download = document.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}

/** Message d'erreur si le justificatif n'est pas accepté par l'API, sinon `null`. */
export function validateDocument(file: File): string | null {
  if (!ATTACHMENT_LIMITS.accept.split(',').includes(file.type)) {
    return `« ${file.name} » n'est ni une image (JPEG, PNG, WebP) ni un PDF.`;
  }
  if (file.size > ATTACHMENT_LIMITS.maxBytes) {
    return `« ${file.name} » dépasse 5 Mo.`;
  }
  return null;
}
