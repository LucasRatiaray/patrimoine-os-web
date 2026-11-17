// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import OwnerDashboard from './OwnerDashboard';
import { fetchOwnerSummary, remindOverdueRent } from '../../../services/dashboardService';
import { fetchRents } from '../../../services/rentService';
import type { OwnerSummary } from '../../../types/dashboard';
import type { RentPayment } from '../../../types/rent';
import type { User } from '../../../types/api';

vi.mock('../../../services/dashboardService', () => ({
  fetchOwnerSummary: vi.fn(),
  remindOverdueRent: vi.fn(),
}));
vi.mock('../../../services/rentService', () => ({ fetchRents: vi.fn() }));

const user = { id: 'u1', firstName: 'Camille', lastName: 'Lefort', role: 'OWNER' } as User;

const summary: OwnerSummary = {
  kpis: {
    occupancyRate: 83,
    totalMonthlyRent: 6420,
    overdueAmount: 730,
    overdueCount: 1,
    openIncidents: 2,
    totalProperties: 6,
    rentedProperties: 5,
  },
  alerts: [
    {
      id: 'rent-1',
      tenantName: 'Karim Diallo',
      propertyAddress: '14 av. Tony Garnier, Lyon',
      amount: 730,
      daysOverdue: 4,
      severity: 'medium',
    },
  ],
  recentActivity: [
    {
      id: 'a1',
      type: 'payment',
      description: 'Loyer de Léa Martin encaissé',
      timestamp: new Date().toISOString(),
      amount: 690,
    },
  ],
  propertySummary: { total: 6, rented: 5, vacant: 0, underWorks: 1 },
  topProperties: [{ id: 'p1', address: 'Maison Écully', monthlyRent: 1450, occupancyRate: 100 }],
};

const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const rent = (id: string, tenantName: string, amount: number, status: RentPayment['status']) =>
  ({
    id,
    tenantId: id,
    tenantName,
    propertyId: id,
    propertyName: 'Bien',
    propertyAddress: 'Lyon',
    amount,
    dueDate: `${thisMonth()}-05`,
    periodKey: thisMonth(),
    status,
    period: 'ce mois',
  }) as RentPayment;

describe('OwnerDashboard', () => {
  beforeEach(() => {
    vi.mocked(fetchOwnerSummary).mockResolvedValue(summary);
    vi.mocked(fetchRents).mockResolvedValue([
      rent('r1', 'Léa Martin', 690, 'payé'),
      rent('r2', 'Karim Diallo', 730, 'en retard'),
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('greets the owner and summarises what needs attention', async () => {
    render(<OwnerDashboard user={user} />);

    expect(await screen.findByText('3 points demandent votre attention :')).toBeDefined();
    expect(screen.getByRole('heading', { name: /Camille/ })).toBeDefined();
    const kpis = screen.getByRole('region', { name: 'Indicateurs du mois' });
    await waitFor(() => expect(within(kpis).getByText(/attendus/).textContent).toMatch(/1\s?420/));
    expect(within(kpis).getByText('83 %')).toBeDefined();
  });

  it('opens the related page from the banner, the indicators and the header', async () => {
    const onNavigate = vi.fn();
    const onNavigateToProperties = vi.fn();
    render(
      <OwnerDashboard
        user={user}
        onNavigate={onNavigate}
        onNavigateToProperties={onNavigateToProperties}
      />,
    );

    fireEvent.click(await screen.findByRole('button', { name: '2 incidents ouverts' }));
    expect(onNavigate).toHaveBeenCalledWith('incidents');
    fireEvent.click(screen.getByRole('button', { name: /Taux d’occupation/ }));
    expect(onNavigateToProperties).toHaveBeenCalledWith('libre');
    fireEvent.click(screen.getByRole('button', { name: /Nouveau bien/ }));
    expect(onNavigateToProperties).toHaveBeenCalledWith('all');
  });

  it('sends a reminder for a late rent and shows it as done', async () => {
    vi.mocked(remindOverdueRent).mockResolvedValue(undefined);
    render(<OwnerDashboard user={user} />);

    await screen.findByText('Karim Diallo', { selector: 'strong' });
    fireEvent.click(screen.getByRole('button', { name: 'Relancer Karim Diallo' }));
    await waitFor(() => expect(remindOverdueRent).toHaveBeenCalledWith('rent-1'));
    expect(
      await screen.findByRole('button', { name: 'Relance envoyée à Karim Diallo' }),
    ).toBeDefined();
  });

  it('reports a failed reminder', async () => {
    vi.mocked(remindOverdueRent).mockRejectedValue(new Error('Network Error'));
    render(<OwnerDashboard user={user} />);

    await screen.findByText('Karim Diallo', { selector: 'strong' });
    fireEvent.click(screen.getByRole('button', { name: 'Relancer Karim Diallo' }));
    expect(await screen.findByRole('alert')).toBeDefined();
  });

  it('keeps the dashboard when only the rent history fails', async () => {
    vi.mocked(fetchRents).mockRejectedValue(new Error('boom'));
    render(<OwnerDashboard user={user} />);

    expect(await screen.findByText(/L’historique des loyers n’a pas pu être chargé/)).toBeDefined();
    expect(screen.getByText('83 %')).toBeDefined();
  });

  it('says so when there is nothing to handle', async () => {
    vi.mocked(fetchOwnerSummary).mockResolvedValue({
      ...summary,
      kpis: { ...summary.kpis, overdueCount: 0, overdueAmount: 0, openIncidents: 0 },
      alerts: [],
    });
    render(<OwnerDashboard user={user} />);

    expect(await screen.findByText(/Rien à traiter/)).toBeDefined();
    expect(screen.queryByText(/demandent votre attention/)).toBeNull();
  });
});
