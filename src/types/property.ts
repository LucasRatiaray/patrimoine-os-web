export type PropertyStatus = 'libre' | 'occupé' | 'travaux';

export interface ComparisonPhoto {
  id: string;
  title: string;
  beforeUrl: string;
  afterUrl: string;
  category: string;
  date?: string;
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
  photos?: string[];
  comparisons?: ComparisonPhoto[];
  documents?: Array<{
    id: string;
    name: string;
    size: string;
    addedDate: string;
    url?: string;
  }>;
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
