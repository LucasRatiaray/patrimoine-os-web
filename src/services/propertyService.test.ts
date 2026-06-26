import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fetchProperties, MOCK_PROPERTIES } from './propertyService';
import { apiClient } from './apiClient';

describe('propertyService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    // Spy on apiClient.get and mock a network failure to test local fallback
    vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('Network Error'));
  });

  it('returns paginated items using page and limit', async () => {
    const page1 = await fetchProperties({ page: 1, limit: 5 });
    expect(page1.properties.length).toBe(5);
    expect(page1.total).toBe(MOCK_PROPERTIES.length);
    expect(page1.totalPages).toBe(Math.ceil(MOCK_PROPERTIES.length / 5));

    const page2 = await fetchProperties({ page: 2, limit: 5 });
    expect(page2.properties.length).toBe(5);
    expect(page2.properties[0].id).not.toBe(page1.properties[0].id);
  });

  it('filters properties by search term', async () => {
    // Search for "Paris"
    const results = await fetchProperties({ page: 1, limit: 100, search: 'Paris' });
    const matchCount = MOCK_PROPERTIES.filter(
      (p) => p.name.toLowerCase().includes('paris') || p.address.toLowerCase().includes('paris'),
    ).length;

    expect(results.properties.length).toBe(matchCount);
    results.properties.forEach((p) => {
      const match = p.name.includes('Paris') || p.address.includes('Paris');
      expect(match).toBe(true);
    });
  });

  it('filters properties by status', async () => {
    const results = await fetchProperties({ page: 1, limit: 100, status: 'libre' });
    const libreCount = MOCK_PROPERTIES.filter((p) => p.status === 'libre').length;

    expect(results.properties.length).toBe(libreCount);
    results.properties.forEach((p) => {
      expect(p.status).toBe('libre');
    });
  });

  it('sorts properties by monthly rent (ascending)', async () => {
    const results = await fetchProperties({
      page: 1,
      limit: 100,
      sortBy: 'monthlyRent',
      sortOrder: 'asc',
    });

    for (let i = 0; i < results.properties.length - 1; i++) {
      expect(results.properties[i].monthlyRent).toBeLessThanOrEqual(
        results.properties[i + 1].monthlyRent,
      );
    }
  });

  it('sorts properties by monthly rent (descending)', async () => {
    const results = await fetchProperties({
      page: 1,
      limit: 100,
      sortBy: 'monthlyRent',
      sortOrder: 'desc',
    });

    for (let i = 0; i < results.properties.length - 1; i++) {
      expect(results.properties[i].monthlyRent).toBeGreaterThanOrEqual(
        results.properties[i + 1].monthlyRent,
      );
    }
  });
});
