// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import PropertyList from './PropertyList';

// Mock Leaflet to prevent canvas/layout exceptions in jsdom environment
vi.mock('leaflet', () => {
  const mockMap = {
    setView: vi.fn().mockReturnThis(),
    fitBounds: vi.fn().mockReturnThis(),
    remove: vi.fn(),
  };
  const mockMarker = {
    addTo: vi.fn().mockReturnThis(),
    bindPopup: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    remove: vi.fn(),
  };
  const mockTileLayer = {
    addTo: vi.fn().mockReturnThis(),
  };

  return {
    default: {
      map: vi.fn(() => mockMap),
      marker: vi.fn(() => mockMarker),
      tileLayer: vi.fn(() => mockTileLayer),
      Icon: {
        Default: {
          prototype: {},
          mergeOptions: vi.fn(),
        },
      },
    },
  };
});

// Mock the property service calls
vi.mock('../../services/propertyService', async (importOriginal) => ({
  // Constantes et utilitaires réels ; seuls les appels réseau sont simulés.
  ...(await importOriginal<typeof import('../../services/propertyService')>()),
  fetchProperties: vi.fn().mockResolvedValue({
    properties: [
      {
        id: 'prop-1',
        name: 'Appartement T3 Test',
        address: '123 Rue de Test, Paris',
        status: 'libre',
        monthlyRent: 1200,
        charges: 100,
        deposit: 1200,
        dpe: 'C (100 kWh/m².an)',
        addedDate: '2026-01-01T00:00:00.000Z',
        description: 'Description de test 1',
      },
      {
        id: 'prop-2',
        name: 'Studio Test Occupé',
        address: '456 Avenue de Test, Lyon',
        status: 'occupé',
        monthlyRent: 600,
        charges: 50,
        deposit: 1200,
        dpe: 'D (160 kWh/m².an)',
        addedDate: '2026-02-01T00:00:00.000Z',
        description: 'Description de test 2',
        tenantName: 'Jean Valjean',
        leaseStart: '2026-02-05',
        leaseDuration: '1 an',
      },
    ],
    total: 2,
    page: 1,
    limit: 5,
    totalPages: 1,
  }),
}));

describe('PropertyList Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders page header title and controls', async () => {
    render(<PropertyList />);

    expect(screen.getByRole('button', { name: /Ajouter un bien/ })).toBeDefined();
    expect(screen.getByRole('searchbox', { name: 'Rechercher un bien' })).toBeDefined();
    expect(screen.getByRole('button', { name: /Tous/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Libres/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Occupés/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /En travaux/i })).toBeDefined();
  });

  it('displays mock properties and their details on load', async () => {
    render(<PropertyList />);

    await waitFor(() => {
      expect(screen.queryByText('Appartement T3 Test')).not.toBeNull();
      expect(screen.queryByText('Studio Test Occupé')).not.toBeNull();
    });
  });

  it('makes each property card reachable as a button and marks the active filter', async () => {
    render(<PropertyList />);

    const open = await screen.findByRole('button', { name: 'Appartement T3 Test' });
    expect(open.closest('article')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Tous' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Libres/ }));
    expect(screen.getByRole('button', { name: /Libres/ }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('filters by status when clicking status filters', async () => {
    const { fetchProperties } = await import('../../services/propertyService');
    render(<PropertyList />);

    const libresBtn = screen.getByRole('button', { name: /Libres/i });
    fireEvent.click(libresBtn);

    expect(fetchProperties).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'libre',
      }),
    );
  });

  it('opens detail drawer when clicking a property card', async () => {
    render(<PropertyList />);

    await waitFor(() => {
      const card = screen.getByText('Appartement T3 Test');
      fireEvent.click(card);
    });

    // Verify detail fields are rendered
    expect(screen.queryAllByText('Appartement T3 Test').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/123 Rue de Test, Paris/).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Description' })).toBeDefined();
    expect(screen.getByText('Description de test 1')).toBeDefined();
  });

  it('allows toggling between Grid and Map display modes', async () => {
    render(<PropertyList />);

    // Verify view toggle buttons are visible
    const gridBtn = screen.getByRole('button', { name: 'Grille' });
    const mapBtn = screen.getByRole('button', { name: 'Carte' });
    expect(gridBtn.getAttribute('aria-pressed')).toBe('true');
    expect(mapBtn.getAttribute('aria-pressed')).toBe('false');

    // Click on Map view button
    fireEvent.click(mapBtn);

    // Wait for the map element to be rendered in the DOM
    await waitFor(() => {
      const mapContainer = document.getElementById('property-map');
      expect(mapContainer).not.toBeNull();
    });

    // Click back to Grid view button
    fireEvent.click(gridBtn);

    // Wait for the grid card to reappear
    await waitFor(() => {
      expect(screen.queryByText('Appartement T3 Test')).not.toBeNull();
    });
  });
});
