// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ReceiptsPortal from './ReceiptsPortal';
import { generateQuittancePDF } from '../../../services/pdfGenerator';
import type { User } from '../../../types/api';

vi.mock('../../../services/pdfGenerator', () => ({
  generateQuittancePDF: vi.fn(),
}));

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
  });

  afterEach(() => {
    cleanup();
  });

  it('renders header text and rents list for tenant', () => {
    render(<ReceiptsPortal user={mockTenantUser} />);

    expect(screen.getByText('Quittances & Historique des Paiements')).toBeDefined();
    expect(screen.getByText(/Accédez à toutes vos quittances de loyer émises/i)).toBeDefined();

    // Alice Martin has paid rents (e.g. rent-juin-1, amount = 630 €)
    expect(screen.getAllByText(/630/i).length).toBeGreaterThan(0);
  });

  it('filters historical rents list when search is entered or status is changed', () => {
    const { container } = render(<ReceiptsPortal user={mockTenantUser} />);

    const searchInput = container.querySelector('#receipt-search') as HTMLInputElement;
    expect(searchInput).toBeDefined();

    // Enter search for non-matching term
    fireEvent.change(searchInput, { target: { value: 'XYZ_NON_EXISTENT' } });
    expect(screen.getByText('Aucun loyer ou quittance trouvé')).toBeDefined();

    // Reset search
    fireEvent.change(searchInput, { target: { value: '' } });
    expect(screen.queryByText('Aucun loyer ou quittance trouvé')).toBeNull();
  });

  it('triggers PDF download when clicking Quittance button on paid rents', () => {
    render(<ReceiptsPortal user={mockTenantUser} />);

    const downloadBtns = screen.getAllByRole('button', { name: /Quittance PDF/i });
    expect(downloadBtns.length).toBeGreaterThan(0);

    fireEvent.click(downloadBtns[0]);
    expect(generateQuittancePDF).toHaveBeenCalled();
  });

  it('displays multiple tenants list for owners with locataires names in column', () => {
    render(<ReceiptsPortal user={mockOwnerUser} />);

    expect(screen.getByText(/Consultez et téléchargez les quittances/i)).toBeDefined();
    
    // Check that column header "Locataire" is present
    expect(screen.getAllByText('Locataire').length).toBeGreaterThan(0);

    // Verify multiple tenants are listed
    expect(screen.getAllByText('Alice Martin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Jean Valjean').length).toBeGreaterThan(0);
  });
});
