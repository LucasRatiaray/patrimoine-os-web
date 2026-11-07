import type { Property, FetchPropertiesParams, PaginatedProperties } from '../types/property';
import { apiClient } from './apiClient';

/** Champs que l'API accepte en écriture (elle refuse tout champ inconnu). */
export type PropertyInput = Pick<
  Property,
  | 'name'
  | 'address'
  | 'status'
  | 'monthlyRent'
  | 'charges'
  | 'deposit'
  | 'dpe'
  | 'description'
  | 'imageUrl'
  | 'photos'
  | 'coordinates'
  | 'listed'
>;

const isRemoteUrl = (url: string | undefined): url is string =>
  typeof url === 'string' && /^https?:\/\//i.test(url);

/**
 * Ne garde que les champs modifiables. Les images encore locales (blob:,
 * data:) ne sont pas envoyées : l'API n'accepte que des URL publiques en
 * attendant la route d'upload.
 */
export function toPropertyInput(property: Partial<Property>): Partial<PropertyInput> {
  const input: Partial<PropertyInput> = {
    name: property.name,
    address: property.address,
    status: property.status,
    monthlyRent: property.monthlyRent,
    charges: property.charges,
    deposit: property.deposit,
    dpe: property.dpe,
    description: property.description,
    coordinates: property.coordinates,
    listed: property.listed,
  };

  if (property.photos !== undefined) {
    input.photos = property.photos.filter(isRemoteUrl);
  }
  if (isRemoteUrl(property.imageUrl)) {
    input.imageUrl = property.imageUrl;
  }

  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  ) as Partial<PropertyInput>;
}

export async function fetchProperties(params: FetchPropertiesParams): Promise<PaginatedProperties> {
  const response = await apiClient.get<PaginatedProperties>('/properties', { params });
  return response.data;
}

export async function fetchProperty(id: string): Promise<Property> {
  const response = await apiClient.get<Property>(`/properties/${id}`);
  return response.data;
}

/** Tous les biens (sélecteurs, filtres) : l'API plafonne une page à 100. */
export async function fetchAllProperties(): Promise<Property[]> {
  const { properties } = await fetchProperties({ page: 1, limit: 100 });
  return properties;
}

export async function createProperty(property: Partial<Property>): Promise<Property> {
  const response = await apiClient.post<Property>('/properties', toPropertyInput(property));
  return response.data;
}

export async function updateProperty(id: string, property: Partial<Property>): Promise<Property> {
  const response = await apiClient.put<Property>(`/properties/${id}`, toPropertyInput(property));
  return response.data;
}

export async function deleteProperty(id: string): Promise<void> {
  await apiClient.delete(`/properties/${id}`);
}
