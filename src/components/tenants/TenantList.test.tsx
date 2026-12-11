// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import TenantList from './TenantList';

// Mock the tenant mock service
vi.mock('../../services/tenantService', () => ({
  fetchTenants: vi.fn((search?: string) => {
    const list = [
      {
        id: 'tenant-1',
        firstName: 'Alice',
        lastName: 'Martin',
        email: 'alice.martin@email.com',
        phone: '06 12 34 56 78',
        status: 'active',
        activeLease: {
          propertyId: 'prop-2',
          propertyName: 'Studio meublé Test',
          propertyAddress: '123 Avenue Test, Lyon',
          monthlyRent: 500,
          charges: 50,
          leaseStart: '2025-09-01',
          leaseDuration: '1 an',
        },
        previousLeases: [],
      },
      {
        id: 'tenant-2',
        firstName: 'Jean',
        lastName: 'Valjean',
        email: 'jean.valjean@email.com',
        phone: '06 98 76 54 32',
        status: 'active',
        activeLease: {
          propertyId: 'prop-4',
          propertyName: 'Maison Test',
          propertyAddress: '456 Chemin Test, Marseille',
          monthlyRent: 1000,
          charges: 100,
          leaseStart: '2025-10-01',
          leaseDuration: '3 ans',
        },
        previousLeases: [],
      },
    ];

    if (!search) return Promise.resolve(list);
    const q = search.toLowerCase();
    return Promise.resolve(list.filter((t) => t.firstName.toLowerCase().includes(q)));
  }),
}));

describe('TenantList Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders page header title, subtitle, and search input', async () => {
    render(<TenantList onNavigateToProperty={vi.fn()} />);

    expect(screen.getByRole('button', { name: /Ajouter un locataire/ })).toBeDefined();
    expect(screen.getByRole('searchbox', { name: 'Rechercher un locataire' })).toBeDefined();
  });

  it('displays active tenants in the list on load and selects the first one', async () => {
    render(<TenantList onNavigateToProperty={vi.fn()} />);

    await waitFor(() => {
      // Verify list contains both tenants
      const listPane = document.querySelector('.tenant-cards-list');
      expect(listPane?.textContent).toContain('Alice Martin');
      expect(listPane?.textContent).toContain('Jean Valjean');

      // First tenant (Alice Martin) details should be selected and displayed in the profile
      expect(screen.getByRole('heading', { name: 'Alice Martin', level: 2 })).toBeDefined();
      expect(screen.getByRole('link', { name: /alice\.martin@email\.com/ })).toBeDefined();
      expect(screen.getByRole('link', { name: /06 12 34 56 78/ })).toBeDefined();
      expect(screen.getByRole('heading', { name: 'Studio meublé Test' })).toBeDefined();
    });
  });

  it('displays the active lease financial specifications correctly', async () => {
    render(<TenantList onNavigateToProperty={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Loyer Hors Charges')).toBeDefined();
      expect(screen.getByText('500 €')).toBeDefined(); // Alice's rent
      expect(screen.getByText('50 €/mois')).toBeDefined(); // Alice's charges
    });
  });

  it('filters list of tenants when search is entered', async () => {
    render(<TenantList onNavigateToProperty={vi.fn()} />);

    // Initially check both are rendered in the list area
    await waitFor(() => {
      const listPane = document.querySelector('.tenant-cards-list');
      expect(listPane?.textContent).toContain('Alice Martin');
      expect(listPane?.textContent).toContain('Jean Valjean');
    });

    const searchInput = screen.getByRole('searchbox', { name: 'Rechercher un locataire' });

    // Type search text
    fireEvent.change(searchInput, { target: { value: 'Jean' } });

    // Wait for debounced search fetch
    await waitFor(() => {
      const listPane = document.querySelector('.tenant-cards-list');
      expect(listPane?.textContent).toContain('Jean Valjean');
      expect(listPane?.textContent).not.toContain('Alice Martin');
    });
  });

  it('triggers onNavigateToProperty callback when consulting active lease', async () => {
    const mockNavigate = vi.fn();
    render(<TenantList onNavigateToProperty={mockNavigate} />);

    await waitFor(() => {
      const consultBtn = screen.getByRole('button', { name: /Consulter le bail & le bien/i });
      fireEvent.click(consultBtn);
    });

    expect(mockNavigate).toHaveBeenCalledWith('prop-2'); // Alice's propertyId
  });
});
