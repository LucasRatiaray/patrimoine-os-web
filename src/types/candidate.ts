import type { PropertyFile } from './property';

/** Justificatifs admis dans un dossier de location (décret n° 2015-1437). */
export type CandidateDocumentCategory = 'identity' | 'residence' | 'professional' | 'tax';

export interface CandidateDocument {
  id: string;
  category: CandidateDocumentCategory;
  name: string;
  mimeType: string;
  /** Taille en octets */
  size: number;
  uploadedAt: string;
  /** Chemin de téléchargement relatif à l'API (jeton requis) */
  url: string;
}

export type CandidateStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export interface CandidateApplication {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  /** Loyer hors charges du bien visé */
  propertyRent: number;
  propertyCharges: number;
  applicantName: string;
  applicantEmail: string;
  occupation: string;
  monthlyIncome: number;
  comment?: string;
  status: CandidateStatus;
  submittedAt: string;
  decidedAt?: string;
  /** Fiche locataire créée à l'acceptation */
  tenantId?: string;
  /** Justificatifs supprimés (dossier refusé ou retiré) */
  documentsPurged: boolean;
  documents: CandidateDocument[];
}

/** Annonce : bien libre publié par son propriétaire. */
export interface Listing {
  id: string;
  name: string;
  address: string;
  monthlyRent: number;
  charges: number;
  deposit: number;
  dpe: string;
  description: string;
  imageUrl?: string;
  photos: string[];
  /** Photos déposées par le bailleur (servies par l'API, authentifiées) */
  uploadedPhotos: PropertyFile[];
  ownerFirstName: string;
}
