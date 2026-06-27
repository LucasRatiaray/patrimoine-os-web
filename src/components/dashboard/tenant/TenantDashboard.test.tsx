// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import TenantDashboard from './TenantDashboard';
import { generateQuittancePDF } from '../../../services/pdfGenerator';
import type { User } from '../../../types/api';

vi.mock('../../../services/pdfGenerator', () => ({
  generateQuittancePDF: vi.fn(),
}));

const mockUser: User = {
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

describe('TenantDashboard Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders tenant active lease details and monthly rent', async () => {
    render(<TenantDashboard user={mockUser} />);

    // Verify header title
    expect(screen.getByText('Mon Espace Locataire')).toBeDefined();

    // Verify lease name
    expect(screen.getByText('Studio meublé proche campus')).toBeDefined();

    // Verify monthly rent (580 €)
    expect(screen.getAllByText(/580/i).length).toBeGreaterThan(0);
  });

  it('displays warning alert banner for pending rents without legal warning', () => {
    const sophieUser: User = {
      id: 'user-2',
      email: 'sophie.moreau@email.com',
      firstName: 'Sophie',
      lastName: 'Moreau',
      role: 'TENANT',
      status: 'ACTIVE',
      isEmailVerified: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    };
    render(<TenantDashboard user={sophieUser} />);

    expect(screen.getByText('Loyer en attente de règlement')).toBeDefined();
    expect(screen.getAllByText(/Juin 2026/i).length).toBeGreaterThan(0);
  });

  it('displays critical legal alert banner when a Mise en Demeure has been sent', () => {
    const jeanUser: User = {
      id: 'user-3',
      email: 'jean.valjean@email.com',
      firstName: 'Jean',
      lastName: 'Valjean',
      role: 'TENANT',
      status: 'ACTIVE',
      isEmailVerified: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    };
    render(<TenantDashboard user={jeanUser} />);

    expect(screen.getByText('Mise en demeure de payer reçue')).toBeDefined();
  });

  it('lists historical rents in a table and allows downloading quittance PDFs', async () => {
    render(<TenantDashboard user={mockUser} />);

    // Verify list headers
    expect(screen.getAllByText('Période').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Échéance/i).length).toBeGreaterThan(0);

    // Alice Martin has paid rents (e.g. rent-juin-1, rent-mai-1)
    expect(screen.getAllByText('Payé').length).toBeGreaterThan(0);

    // Click "Quittance PDF" download button on first paid row
    const downloadBtns = screen.getAllByRole('button', { name: /Quittance PDF/i });
    expect(downloadBtns.length).toBeGreaterThan(0);
    
    fireEvent.click(downloadBtns[0]);
    expect(generateQuittancePDF).toHaveBeenCalled();
  });
});
