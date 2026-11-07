// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ReceiptsPortal from './ReceiptsPortal';
import { generateQuittancePDF } from '../../../services/pdfGenerator';
import { fetchRents } from '../../../services/rentService';
import { fetchMyRents, fetchPortalOverview } from '../../../services/tenantPortalService';
import type { User } from '../../../types/api';
import type { RentPayment } from '../../../types/rent';

vi.mock('../../../services/pdfGenerator', () => ({
  generateQuittancePDF: vi.fn(),
}));

vi.mock('../../../services/rentService', () => ({
  fetchRents: vi.fn(),
}));

vi.mock('../../../services/tenantPortalService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/tenantPortalService')>();
  return { ...actual, fetchPortalOverview: vi.fn(), fetchMyRents: vi.fn() };
});

const rent = (fields: Partial<RentPayment>): RentPayment => ({
  id: 'rent-1',
  leaseId: 'lease-1',
  tenantId: 'tenant-1',
  tenantName: 'Alice Martin',
  propertyId: 'prop-1',
  propertyName: 'Studio meublé',
  propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
  amount: 630,
  charges: 50,
  dueDate: '2026-06-05',
  status: 'payé',
  period: 'Juin 2026',
  paymentDate: '2026-06-04',
  ...fields,
});

const mockTenantUser: User = {
  id: 'user-1',
  email: 'alice.martin@email.com',
  firstName: 'Alice',
  lastName: 'Martin',
  role: 'TENANT',
  status: 'ACTIVE',
  isEmailVerified: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const mockOwnerUser: User = {
  id: 'user-2',
  email: 'owner@example.com',
  firstName: 'Jean',
  lastName: 'Dupont',
  role: 'OWNER',
  status: 'ACTIVE',
  isEmailVerified: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('ReceiptsPortal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchPortalOverview).mockResolvedValue({
      linked: true,
      profile: {
        firstName: 'Alice',
        lastName: 'Martin',
        email: 'alice.martin@email.com',
        phone: '',
      },
      leases: [
        {
          leaseId: 'lease-1',
          propertyId: 'prop-1',
          propertyName: 'Studio meublé',
          propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
          monthlyRent: 580,
          charges: 50,
          deposit: 580,
          leaseStart: '2025-09-15',
          leaseDuration: '1 an (meublé)',
          status: 'active',
          ownerName: 'Jean Proprio',
          ownerEmail: 'proprio@example.com',
        },
      ],
    });
    vi.mocked(fetchMyRents).mockResolvedValue([rent({})]);
    vi.mocked(fetchRents).mockResolvedValue([
      rent({}),
      rent({
        id: 'rent-2',
        tenantName: 'Jean Valjean',
        status: 'en retard',
        paymentDate: undefined,
      }),
    ]);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders header text and rents list for tenant', async () => {
    render(<ReceiptsPortal user={mockTenantUser} />);

    expect(await screen.findByText('Quittances & Historique des Paiements')).toBeDefined();
    expect(screen.getByText(/Accédez à toutes vos quittances de loyer émises/i)).toBeDefined();

    // Alice Martin has paid rents (e.g. rent-juin-1, amount = 630 €)
    expect(screen.getAllByText(/630/i).length).toBeGreaterThan(0);
  });

  it('filters historical rents list when search is entered or status is changed', async () => {
    const { container } = render(<ReceiptsPortal user={mockTenantUser} />);
    await screen.findAllByText(/630/i);

    const searchInput = container.querySelector('#receipt-search') as HTMLInputElement;
    expect(searchInput).toBeDefined();

    // Enter search for non-matching term
    fireEvent.change(searchInput, { target: { value: 'XYZ_NON_EXISTENT' } });
    expect(screen.getByText('Aucun loyer ou quittance trouvé')).toBeDefined();

    // Reset search
    fireEvent.change(searchInput, { target: { value: '' } });
    expect(screen.queryByText('Aucun loyer ou quittance trouvé')).toBeNull();
  });

  it('triggers PDF download with the landlord of the lease on paid rents', async () => {
    render(<ReceiptsPortal user={mockTenantUser} />);

    const downloadBtns = await screen.findAllByRole('button', { name: /Quittance PDF/i });
    expect(downloadBtns.length).toBeGreaterThan(0);

    fireEvent.click(downloadBtns[0]);
    expect(generateQuittancePDF).toHaveBeenCalledWith(expect.objectContaining({ id: 'rent-1' }), {
      name: 'Jean Proprio',
      email: 'proprio@example.com',
    });
  });

  it('displays multiple tenants list for owners with locataires names in column', async () => {
    render(<ReceiptsPortal user={mockOwnerUser} />);

    expect(await screen.findByText(/Consultez et téléchargez les quittances/i)).toBeDefined();
    await screen.findAllByText('Jean Valjean');

    // Check that column header "Locataire" is present
    expect(screen.getAllByText('Locataire').length).toBeGreaterThan(0);

    // Verify multiple tenants are listed
    expect(screen.getAllByText('Alice Martin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Jean Valjean').length).toBeGreaterThan(0);
  });
});
