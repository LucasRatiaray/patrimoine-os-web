import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createProperty,
  fetchProperties,
  toPropertyInput,
  updateProperty,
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
      history: [],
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
    await updateProperty('p1', { monthlyRent: 900, history: [] });

    expect(post).toHaveBeenCalledWith('/properties', { name: 'T2' });
    expect(put).toHaveBeenCalledWith('/properties/p1', { monthlyRent: 900 });
  });
});
