export type PropertyStatus = 'libre' | 'occupé' | 'travaux';

export interface ComparisonPhoto {
  id: string;
  title: string;
  beforeUrl: string;
  afterUrl: string;
  category: string;
  date?: string;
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
  history?: Array<{
    id: string;
    date: string;
    type: 'tenant' | 'repair' | 'incident';
    title: string;
    description: string;
  }>;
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
