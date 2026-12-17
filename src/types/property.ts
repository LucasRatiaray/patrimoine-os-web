export type PropertyStatus = 'libre' | 'occupé' | 'travaux';

export interface ComparisonPhoto {
  id: string;
  title: string;
  /** Route authentifiée de l'API (`/properties/…/before`) ou URL externe */
  beforeUrl: string;
  afterUrl: string;
  category: string;
  /** Fin des travaux, ou date d'ajout (AAAA-MM-JJ) */
  date?: string;
  addedDate?: string;
}

/** Comparatif saisi, avant son envoi à l'API. */
export interface ComparisonDraft {
  title: string;
  category: string;
  /** AAAA-MM-JJ, facultative */
  date?: string;
  before: File;
  after: File;
}

export type PropertyFileKind = 'photo' | 'document';

/** Photo de la galerie ou document du coffre-fort, stocké par l'API. */
export interface PropertyFile {
  id: string;
  kind: PropertyFileKind;
  name: string;
  mimeType: string;
  /** Taille en octets */
  size: number;
  addedDate: string;
  /** Route de téléchargement, relative à l'API (authentifiée) */
  url: string;
}

export interface Property {
  id: string;
  name: string;
  address: string;
  status: PropertyStatus;
  monthlyRent: number;
  charges: number;
  deposit: number;
  dpe: string; // e.g., "C (124 kWh/m².an)"
  addedDate: string; // ISO date string
  imageUrl?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  description: string;
  /** Annonce publiée : les candidats peuvent déposer un dossier tant que le bien est libre */
  listed?: boolean;
  tenantName?: string;
  leaseStart?: string;
  leaseDuration?: string;
  /** Photos externes (URL publiques) ; les photos déposées sont dans `files`. */
  photos?: string[];
  /** Photos et documents déposés */
  files?: PropertyFile[];
  comparisons?: ComparisonPhoto[];
}

/** Événement passé du bien : bail, travaux ou incident. */
export interface PropertyHistoryEvent {
  id: string;
  date: string;
  type: 'tenant' | 'repair' | 'incident';
  title: string;
  description: string;
}

export interface FetchPropertiesParams {
  page: number;
  limit: number;
  search?: string;
  status?: PropertyStatus | 'all';
  sortBy?: 'addedDate' | 'monthlyRent';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedProperties {
  properties: Property[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
