// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import AdminDashboard, { formatUptime } from './AdminDashboard';
import { fetchAdminOverview } from '../../services/adminService';
import type { AdminOverview } from '../../types/admin';

vi.mock('../../services/adminService', () => ({ fetchAdminOverview: vi.fn() }));

const overview: AdminOverview = {
  users: {
    total: 120,
    owners: 70,
    tenants: 48,
    admins: 2,
    newLast30Days: 9,
    activeLast30Days: 60,
    verifiedRate: 95,
    twoFactorRate: 12,
    suspended: 1,
    locked: 2,
  },
  signups: [
    { month: '2026-11', label: 'Novembre 2026', owners: 4, tenants: 3 },
    { month: '2026-12', label: 'Décembre 2026', owners: 1, tenants: 1 },
  ],
  activity: {
    properties: 30,
    vacantProperties: 10,
    occupiedProperties: 18,
    propertiesUnderWorks: 2,
    listedProperties: 5,
    activeLeases: 18,
    rentsCollectedThisMonth: 12500,
    overdueRents: 3,
    overdueAmount: 2100,
    openIncidents: 4,
    pendingApplications: 6,
  },
  system: {
    database: 'up',
    databaseLatencyMs: 4,
    uptimeSeconds: 7_500,
    nodeVersion: 'v22.19.0',
    memoryRssMb: 140,
    environment: 'production',
    checkedAt: new Date().toISOString(),
  },
};

describe('AdminDashboard', () => {
  beforeEach(() => {
    vi.mocked(fetchAdminOverview).mockResolvedValue(overview);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('affiche les indicateurs réels de la plateforme', async () => {
    render(<AdminDashboard />);

    const kpis = await screen.findByRole('region', { name: 'Indicateurs clés' });
    expect(within(kpis).getByText('120')).toBeDefined();
    expect(within(kpis).getByText('+9')).toBeDefined();
    expect(within(kpis).getByText('30')).toBeDefined();
    expect(within(kpis).getByText(/2\s?100\s?€/)).toBeDefined();
    expect(screen.getByText('Opérationnel')).toBeDefined();
    expect(screen.getByText('Production · Node 22.19.0')).toBeDefined();
  });

  it('donne un tableau lisible des inscriptions aux lecteurs d’écran', async () => {
    render(<AdminDashboard />);

    const table = await screen.findByRole('table', { name: 'Inscriptions par mois' });
    const row = within(table).getByRole('row', { name: /Novembre 2026/ });
    expect(within(row).getByText('4')).toBeDefined();
    expect(within(row).getByText('3')).toBeDefined();
  });

  it('ouvre la gestion des comptes filtrée sur les comptes verrouillés', async () => {
    const onOpenUsers = vi.fn();
    render(<AdminDashboard onOpenUsers={onOpenUsers} />);

    fireEvent.click(await screen.findByRole('button', { name: /Comptes verrouillés/ }));
    expect(onOpenUsers).toHaveBeenCalledWith('locked');

    fireEvent.click(screen.getByRole('button', { name: 'Gérer les comptes' }));
    expect(onOpenUsers).toHaveBeenLastCalledWith();
  });

  it('signale une base de données injoignable', async () => {
    vi.mocked(fetchAdminOverview).mockResolvedValue({
      ...overview,
      system: { ...overview.system, database: 'down', databaseLatencyMs: null },
    });
    render(<AdminDashboard />);

    expect(await screen.findByText(/La base de données ne répond pas/)).toBeDefined();
    expect(screen.getByText('Dégradé')).toBeDefined();
  });

  it('affiche un message si le chargement échoue', async () => {
    vi.mocked(fetchAdminOverview).mockRejectedValue({ response: { data: { message: 'Refusé' } } });
    render(<AdminDashboard />);

    expect((await screen.findByRole('alert')).textContent).toContain('Refusé');
  });
});

describe('formatUptime', () => {
  it('formate une durée en jours, heures ou minutes', () => {
    expect(formatUptime(300)).toBe('5 min');
    expect(formatUptime(7_500)).toBe('2 h 5 min');
    expect(formatUptime(90_000)).toBe('1 j 1 h');
  });
});
