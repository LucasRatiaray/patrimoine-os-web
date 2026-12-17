import type {
  ComparisonDraft,
  Property,
  FetchPropertiesParams,
  PaginatedProperties,
  PropertyFileKind,
  PropertyHistoryEvent,
} from '../types/property';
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
 * data:) ne sont pas envoyées : `photos` et `imageUrl` n'acceptent que des
 * URL publiques, les fichiers passent par `uploadPropertyFiles`.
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

export async function fetchPropertyHistory(id: string): Promise<PropertyHistoryEvent[]> {
  const response = await apiClient.get<PropertyHistoryEvent[]>(`/properties/${id}/history`);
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

// --- Photos et documents ---

/** Limites appliquées par l'API (vérifiées ici pour répondre sans attendre). */
export const PROPERTY_FILE_LIMITS = {
  maxBytes: 5 * 1024 * 1024,
  perUpload: 10,
  perKind: { photo: 20, document: 30 } as Record<PropertyFileKind, number>,
};

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPTED_TYPES: Record<PropertyFileKind, string[]> = {
  photo: IMAGE_TYPES,
  document: ['application/pdf', ...IMAGE_TYPES],
};

/** Valeur de l'attribut `accept` du sélecteur de fichiers. */
export const ACCEPT_ATTRIBUTE: Record<PropertyFileKind, string> = {
  photo: IMAGE_TYPES.join(','),
  document: ACCEPTED_TYPES.document.join(','),
};

/** Une image va dans la galerie, un PDF dans le coffre-fort. */
export function kindForFile(file: File): PropertyFileKind | null {
  if (IMAGE_TYPES.includes(file.type)) return 'photo';
  if (file.type === 'application/pdf') return 'document';
  return null;
}

/**
 * Premier problème des fichiers choisis, ou null. `existing` est le nombre
 * de fichiers de ce type déjà sur le bien.
 */
export function validatePropertyFiles(
  kind: PropertyFileKind,
  files: File[],
  existing: number,
): string | null {
  for (const file of files) {
    if (!ACCEPTED_TYPES[kind].includes(file.type)) {
      return kind === 'photo'
        ? `« ${file.name} » n’est pas une image JPEG, PNG ou WebP.`
        : `« ${file.name} » n’est ni un PDF ni une image (JPEG, PNG, WebP).`;
    }
    if (file.size > PROPERTY_FILE_LIMITS.maxBytes) {
      return `« ${file.name} » dépasse 5 Mo.`;
    }
  }
  const max = PROPERTY_FILE_LIMITS.perKind[kind];
  if (existing + files.length > max) {
    const label = kind === 'photo' ? 'photos' : 'documents';
    return `Limite de ${max} ${label} par bien : encore ${Math.max(max - existing, 0)} possible(s).`;
  }
  return null;
}

/**
 * Envoie des fichiers d'un même type, par lots de 10 (limite de l'API).
 * `onProgress` reçoit l'avancement global, de 0 à 100. Renvoie le bien à jour.
 */
export async function uploadPropertyFiles(
  propertyId: string,
  kind: PropertyFileKind,
  files: File[],
  onProgress?: (percent: number) => void,
): Promise<Property> {
  const total = files.reduce((sum, f) => sum + f.size, 0) || 1;
  let sent = 0;
  let property: Property | null = null;

  for (let i = 0; i < files.length; i += PROPERTY_FILE_LIMITS.perUpload) {
    const batch = files.slice(i, i + PROPERTY_FILE_LIMITS.perUpload);
    const batchBytes = batch.reduce((sum, f) => sum + f.size, 0);
    const form = new FormData();
    form.append('kind', kind);
    batch.forEach((file) => form.append('files', file));

    const response = await apiClient.post<Property>(`/properties/${propertyId}/files`, form, {
      // Sans cela, l'en-tête JSON par défaut ferait convertir le formulaire en JSON.
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        const ratio = event.total ? event.loaded / event.total : 0;
        onProgress?.(Math.min(99, Math.round(((sent + ratio * batchBytes) / total) * 100)));
      },
    });
    sent += batchBytes;
    property = response.data;
  }

  onProgress?.(100);
  if (property === null) {
    return fetchProperty(propertyId);
  }
  return property;
}

export async function deletePropertyFile(propertyId: string, fileId: string): Promise<void> {
  await apiClient.delete(`/properties/${propertyId}/files/${fileId}`);
}

/** Contenu d'un fichier servi par l'API (les routes demandent le jeton). */
export async function fetchFileBlob(url: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(url, { responseType: 'blob' });
  return response.data;
}

/** Ouvre le téléchargement d'un fichier de l'API sous son nom d'origine. */
export async function downloadFile(url: string, name: string): Promise<void> {
  const blob = await fetchFileBlob(url);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

// --- Comparatifs avant/après ---

export const MAX_COMPARISONS_PER_PROPERTY = 20;

/** Enregistre un comparatif et ses deux photos ; renvoie le bien à jour. */
export async function createComparison(
  propertyId: string,
  draft: ComparisonDraft,
  onProgress?: (percent: number) => void,
): Promise<Property> {
  const form = new FormData();
  form.append('title', draft.title);
  form.append('category', draft.category);
  if (draft.date) form.append('doneOn', draft.date);
  form.append('before', draft.before);
  form.append('after', draft.after);

  const response = await apiClient.post<Property>(`/properties/${propertyId}/comparisons`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
    },
  });
  return response.data;
}

export async function deleteComparison(propertyId: string, comparisonId: string): Promise<void> {
  await apiClient.delete(`/properties/${propertyId}/comparisons/${comparisonId}`);
}

/** Les images servies par l'API demandent le jeton ; les URL externes non. */
export const isApiFileUrl = (url: string) => url.startsWith('/');
