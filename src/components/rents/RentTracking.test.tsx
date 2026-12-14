// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import RentTracking from './RentTracking';
import { fetchRents, updateRentStatus } from '../../services/rentService';
import { generateQuittancePDF } from '../../services/pdfGenerator';

// Mock the services
vi.mock('../../services/rentService', () => ({
  fetchRents: vi.fn(),
  updateRentStatus: vi.fn(),
}));

// La vraie génération écrirait le PDF sur le disque (jsPDF hors navigateur).
vi.mock('../../services/pdfGenerator', () => ({
  generateQuittancePDF: vi.fn(),
}));

vi.mock('../../services/propertyService', () => ({
  fetchAllProperties: vi.fn().mockResolvedValue([
    { id: 'prop-1', name: 'Studio meublé' },
    { id: 'prop-2', name: 'Maison avec jardin' },
  ]),
}));

const mockPayments = [
  {
    id: 'rent-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-1',
    propertyName: 'Studio meublé',
    propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
    amount: 630,
    dueDate: '2026-06-05',
    status: 'payé' as const,
    period: 'Juin 2026',
    paymentDate: '2026-06-04',
  },
  {
    id: 'rent-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-2',
    propertyName: 'Maison avec jardin',
    propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
    amount: 1530,
    dueDate: '2026-06-05',
    status: 'en retard' as const,
    period: 'Juin 2026',
  },
];

describe('RentTracking Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchRents).mockResolvedValue(mockPayments);
    vi.mocked(updateRentStatus).mockResolvedValue({
      id: 'rent-2',
      tenantId: 'tenant-2',
      tenantName: 'Jean Valjean',
      propertyId: 'prop-2',
      propertyName: 'Maison avec jardin',
      propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
      amount: 1530,
      dueDate: '2026-06-05',
      status: 'payé' as const,
      period: 'Juin 2026',
      paymentDate: '2026-06-26',
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders summary values and table rows on mount', async () => {
    render(<RentTracking />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des loyers/i)).toBeNull();
    });

    // Verify KPIs
    expect(screen.getByText('Loyers encaissés')).toBeDefined();
    expect(screen.getAllByText(/630/)).toHaveLength(2); // Alice Martin paid
    expect(screen.getByText('Loyers en retard')).toBeDefined();
    expect(screen.getAllByText(/1.*530/)).toHaveLength(2); // Jean Valjean late

    // Verify table rows
    expect(screen.getByText('Alice Martin')).toBeDefined();
    expect(screen.getByText('Jean Valjean')).toBeDefined();
    expect(screen.getAllByText('Studio meublé').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Maison avec jardin').length).toBeGreaterThan(0);
  });

  it('triggers fetchRents with correct parameters when changing status filter', async () => {
    render(<RentTracking />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des loyers/i)).toBeNull();
    });

    const statusFilter = screen.getByLabelText(/Statut/i);
    fireEvent.change(statusFilter, { target: { value: 'payé' } });

    await waitFor(() => {
      expect(fetchRents).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status: 'payé',
        }),
      );
    });
  });

  it('triggers fetchRents with correct parameters when changing property filter', async () => {
    render(<RentTracking />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des loyers/i)).toBeNull();
    });

    const propFilter = screen.getByLabelText(/Bien immobilier/i);
    fireEvent.change(propFilter, { target: { value: 'prop-1' } });

    await waitFor(() => {
      expect(fetchRents).toHaveBeenLastCalledWith(
        expect.objectContaining({
          propertyId: 'prop-1',
        }),
      );
    });
  });

  it('triggers fetchRents with correct parameters when changing period filter', async () => {
    render(<RentTracking />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des loyers/i)).toBeNull();
    });

    // Les options sont les 12 derniers mois, au format AAAA-MM attendu par l'API.
    const periodFilter = screen.getByLabelText(/Période/i) as HTMLSelectElement;
    const lastMonth = periodFilter.options[2].value;
    expect(lastMonth).toMatch(/^\d{4}-\d{2}$/);
    fireEvent.change(periodFilter, { target: { value: lastMonth } });

    await waitFor(() => {
      expect(fetchRents).toHaveBeenLastCalledWith(
        expect.objectContaining({
          period: lastMonth,
        }),
      );
    });
  });

  it('toggles sort order and refetches when clicking due date column header', async () => {
    render(<RentTracking />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des loyers/i)).toBeNull();
    });

    // Clicking Échéance column header
    const dateHeader = screen.getByRole('button', { name: /^Échéance/ });
    expect(dateHeader.closest('th')?.getAttribute('aria-sort')).toBe('descending');
    fireEvent.click(dateHeader);

    await waitFor(() => {
      expect(fetchRents).toHaveBeenLastCalledWith(
        expect.objectContaining({
          sortOrder: 'asc',
        }),
      );
    });
  });

  it('opens PaymentForm when clicking Encaisser button and submits payment', async () => {
    render(<RentTracking />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des loyers/i)).toBeNull();
    });

    const collectBtn = screen.getByRole('button', { name: /Encaisser/i });
    fireEvent.click(collectBtn);

    // Verify modal is open and has details
    expect(screen.getByText('Enregistrer un paiement')).toBeDefined();

    // Click submit in form modal
    const submitBtn = screen.getByRole('button', { name: /Enregistrer le paiement/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(updateRentStatus).toHaveBeenCalledWith(
        'rent-2',
        'payé',
        expect.objectContaining({
          amountPaid: 1530,
          paymentMethod: 'Virement bancaire',
        }),
      );
      expect(fetchRents).toHaveBeenCalledTimes(2); // Initial + reload on status change
    });
    expect(generateQuittancePDF).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'rent-2', tenantName: 'Jean Valjean', status: 'payé' }),
      expect.anything(),
    );
  });
});
