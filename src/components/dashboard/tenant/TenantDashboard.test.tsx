// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import TenantDashboard from './TenantDashboard';
import { generateQuittancePDF } from '../../../services/pdfGenerator';
import {
  fetchMyReminders,
  fetchMyRents,
  fetchPortalOverview,
} from '../../../services/tenantPortalService';
import type { User } from '../../../types/api';
import type { RentPayment, RentReminder } from '../../../types/rent';
import type { PortalOverview } from '../../../types/tenantPortal';

vi.mock('../../../services/pdfGenerator', () => ({
  generateQuittancePDF: vi.fn(),
}));

vi.mock('../../../services/tenantPortalService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/tenantPortalService')>();
  return {
    ...actual,
    fetchPortalOverview: vi.fn(),
    fetchMyRents: vi.fn(),
    fetchMyReminders: vi.fn(),
  };
});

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

const overview: PortalOverview = {
  linked: true,
  profile: { firstName: 'Alice', lastName: 'Martin', email: mockUser.email, phone: '' },
  leases: [
    {
      leaseId: 'lease-1',
      propertyId: 'prop-1',
      propertyName: 'Studio meublé proche campus',
      propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
      monthlyRent: 580,
      charges: 50,
      deposit: 580,
      leaseStart: '2025-09-15',
      leaseDuration: '1 an (meublé)',
      status: 'active',
      ownerName: 'Jean Proprio',
      ownerEmail: 'owner@example.com',
    },
  ],
};

const rent = (fields: Partial<RentPayment>): RentPayment => ({
  id: 'rent-x',
  leaseId: 'lease-1',
  tenantId: 'tenant-1',
  tenantName: 'Alice Martin',
  propertyId: 'prop-1',
  propertyName: 'Studio meublé proche campus',
  propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
  amount: 630,
  charges: 50,
  dueDate: '2026-05-05',
  status: 'payé',
  period: 'Mai 2026',
  paymentDate: '2026-05-04',
  ...fields,
});

const setup = (rents: RentPayment[], reminders: RentReminder[] = []) => {
  vi.mocked(fetchPortalOverview).mockResolvedValue(overview);
  vi.mocked(fetchMyRents).mockResolvedValue(rents);
  vi.mocked(fetchMyReminders).mockResolvedValue(reminders);
  render(<TenantDashboard user={mockUser} />);
};

describe('TenantDashboard Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders tenant active lease details and monthly rent', async () => {
    setup([rent({})]);

    expect(await screen.findByText('Mon Espace Locataire')).toBeDefined();
    expect(screen.getByText('Studio meublé proche campus')).toBeDefined();
    expect(screen.getAllByText(/580/i).length).toBeGreaterThan(0);
  });

  it('displays warning alert banner for pending rents without legal warning', async () => {
    setup([
      rent({ id: 'rent-juin', status: 'en retard', period: 'Juin 2026', paymentDate: undefined }),
    ]);

    expect(await screen.findByText('Loyer en attente de règlement')).toBeDefined();
    expect(screen.getAllByText(/Juin 2026/i).length).toBeGreaterThan(0);
  });

  it('displays critical legal alert banner when a Mise en Demeure has been sent', async () => {
    setup(
      [rent({ id: 'rent-avril', status: 'impayé', paymentDate: undefined })],
      [
        {
          id: 'rem-1',
          rentId: 'rent-avril',
          type: 'mise_en_demeure',
          date: '2026-05-20',
          status: 'envoyé',
        },
      ],
    );

    expect(await screen.findByText('Mise en demeure de payer reçue')).toBeDefined();
  });

  it('explains how to get linked when no tenant record matches the account', async () => {
    vi.mocked(fetchPortalOverview).mockResolvedValue({ ...overview, linked: false, leases: [] });
    vi.mocked(fetchMyRents).mockResolvedValue([]);
    vi.mocked(fetchMyReminders).mockResolvedValue([]);
    render(<TenantDashboard user={mockUser} />);

    expect(await screen.findByText('Espace Locataire non configuré')).toBeDefined();
  });

  it('lists historical rents and downloads the receipt with the landlord of the lease', async () => {
    setup([rent({ id: 'rent-mai' })]);

    const downloadBtns = await screen.findAllByRole('button', { name: /Quittance PDF/i });
    expect(screen.getAllByText('Payé').length).toBeGreaterThan(0);

    fireEvent.click(downloadBtns[0]);
    expect(generateQuittancePDF).toHaveBeenCalledWith(expect.objectContaining({ id: 'rent-mai' }), {
      name: 'Jean Proprio',
      email: 'owner@example.com',
    });
  });
});
