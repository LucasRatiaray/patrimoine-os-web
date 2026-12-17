import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createProperty,
  fetchProperties,
  kindForFile,
  toPropertyInput,
  updateProperty,
  uploadPropertyFiles,
  validatePropertyFiles,
} from './propertyService';
import { apiClient } from './apiClient';
import type { Property } from '../types/property';

describe('propertyService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('transmet pagination, recherche et filtres à l’API', async () => {
    const page = { properties: [], total: 0, page: 2, limit: 5, totalPages: 0 };
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: page });

    const result = await fetchProperties({ page: 2, limit: 5, search: 'Lyon', status: 'libre' });

    expect(get).toHaveBeenCalledWith('/properties', {
      params: { page: 2, limit: 5, search: 'Lyon', status: 'libre' },
    });
    expect(result).toEqual(page);
  });

  it('propage les erreurs réseau au lieu de servir des données fictives', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('Network Error'));

    await expect(fetchProperties({ page: 1, limit: 5 })).rejects.toThrow('Network Error');
  });

  it('n’envoie que les champs modifiables et les images déjà en ligne', () => {
    const property = {
      id: 'p1',
      addedDate: '2026-01-01',
      name: 'T2',
      address: '1 rue X',
      status: 'libre',
      monthlyRent: 700,
      charges: 50,
      deposit: 700,
      dpe: 'C',
      description: '',
      imageUrl: 'blob:http://localhost/123',
      photos: ['https://cdn.test/a.jpg', 'blob:http://localhost/123', 'data:image/png;base64,AA'],
      comparisons: [],
      tenantName: 'Alice',
    } as Property;

    expect(toPropertyInput(property)).toEqual({
      name: 'T2',
      address: '1 rue X',
      status: 'libre',
      monthlyRent: 700,
      charges: 50,
      deposit: 700,
      dpe: 'C',
      description: '',
      photos: ['https://cdn.test/a.jpg'],
    });
  });

  it('crée et modifie un bien avec le corps nettoyé', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'new' } });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: { id: 'p1' } });

    await createProperty({ name: 'T2', id: 'ignored', addedDate: 'x' });
    await updateProperty('p1', { monthlyRent: 900, comparisons: [] });

    expect(post).toHaveBeenCalledWith('/properties', { name: 'T2' });
    expect(put).toHaveBeenCalledWith('/properties/p1', { monthlyRent: 900 });
  });

  it('envoie les fichiers en multipart, par lots de 10, avec l’avancement global', async () => {
    const property = { id: 'prop-1', files: [] } as unknown as Property;
    const post = vi.spyOn(apiClient, 'post').mockImplementation(async (_url, _form, config) => {
      config?.onUploadProgress?.({ loaded: 1, total: 2 } as never);
      return { data: property };
    });
    const files = Array.from(
      { length: 12 },
      (_, i) => new File(['abcd'], `p${i}.jpg`, { type: 'image/jpeg' }),
    );
    const progress: number[] = [];

    const result = await uploadPropertyFiles('prop-1', 'photo', files, (p) => progress.push(p));

    expect(result).toBe(property);
    expect(post).toHaveBeenCalledTimes(2);
    const [url, form, config] = post.mock.calls[0];
    expect(url).toBe('/properties/prop-1/files');
    // L'en-tête JSON par défaut ferait convertir le FormData en JSON par axios.
    expect(config?.headers).toEqual({ 'Content-Type': 'multipart/form-data' });
    expect((form as FormData).get('kind')).toBe('photo');
    expect((form as FormData).getAll('files')).toHaveLength(10);
    expect((post.mock.calls[1][1] as FormData).getAll('files')).toHaveLength(2);
    expect(progress.at(-1)).toBe(100);
    expect(progress.every((p, i) => i === 0 || p >= progress[i - 1])).toBe(true);
  });

  it('classe et vérifie les fichiers avant tout envoi', () => {
    const jpg = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
    const pdf = new File(['x'], 'b.pdf', { type: 'application/pdf' });
    const txt = new File(['x'], 'c.txt', { type: 'text/plain' });

    expect(kindForFile(jpg)).toBe('photo');
    expect(kindForFile(pdf)).toBe('document');
    expect(kindForFile(txt)).toBeNull();

    expect(validatePropertyFiles('photo', [jpg], 0)).toBeNull();
    expect(validatePropertyFiles('document', [jpg, pdf], 0)).toBeNull();
    expect(validatePropertyFiles('photo', [pdf], 0)).toMatch(/pas une image/);
    expect(validatePropertyFiles('photo', [jpg, jpg], 19)).toMatch(/encore 1 possible/);
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.pdf', {
      type: 'application/pdf',
    });
    expect(validatePropertyFiles('document', [big], 0)).toMatch(/dépasse 5 Mo/);
  });
});
