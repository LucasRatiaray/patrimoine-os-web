import { apiClient } from './apiClient';
import type { OwnerSummary } from '../types/dashboard';

// ─── Mock data (used when backend is unavailable) ─────────────────────
export const MOCK_OWNER_SUMMARY: OwnerSummary = {
  kpis: {
    occupancyRate: 86.4,
    totalMonthlyRent: 124680,
    overdueAmount: 12340,
    overdueCount: 3,
    openIncidents: 2,
    totalProperties: 28,
    rentedProperties: 24,
  },
  alerts: [
    {
      id: 'alert-1',
      tenantName: 'Marc Lefebvre',
      propertyAddress: '12 Rue du Faubourg, 75010 Paris',
      amount: 1250,
      daysOverdue: 18,
      severity: 'high',
    },
    {
      id: 'alert-2',
      tenantName: 'Sophie Moreau',
      propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
      amount: 890,
      daysOverdue: 9,
      severity: 'high',
    },
    {
      id: 'alert-3',
      tenantName: 'Pierre Durand',
      propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
      amount: 740,
      daysOverdue: 5,
      severity: 'medium',
    },
  ],
  recentActivity: [
    {
      id: 'act-1',
      type: 'payment',
      description: 'Loyer reçu — Alice Martin (Apt. 3B, Montpellier)',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      amount: 980,
    },
    {
      id: 'act-2',
      type: 'lease',
      description: 'Nouveau bail signé — Thomas Bernard (Studio, Nantes)',
      timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'act-3',
      type: 'incident',
      description: 'Incident déclaré — Fuite cuisine (12 Rue du Faubourg, Paris)',
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'act-4',
      type: 'payment',
      description: 'Loyer reçu — Camille Robert (T2, Bordeaux)',
      timestamp: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
      amount: 1100,
    },
    {
      id: 'act-5',
      type: 'document',
      description: 'Quittance générée — Janvier 2026 (7 biens)',
      timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
  propertySummary: {
    total: 28,
    rented: 24,
    vacant: 2,
    visiting: 2,
  },
  topProperties: [
    {
      id: 'prop-1',
      address: '15 Avenue Montaigne, 75008 Paris',
      monthlyRent: 3200,
      occupancyRate: 100,
    },
    {
      id: 'prop-2',
      address: '8 Rue de la Paix, 06000 Nice',
      monthlyRent: 2100,
      occupancyRate: 100,
    },
    {
      id: 'prop-3',
      address: '22 Cours Mirabeau, 13100 Aix-en-Provence',
      monthlyRent: 1800,
      occupancyRate: 100,
    },
  ],
};

// ─── API fetch with mock fallback ─────────────────────────────────────
export async function fetchOwnerSummary(): Promise<OwnerSummary> {
  try {
    const response = await apiClient.get<OwnerSummary>('/dashboard/owner/summary');
    return response.data;
  } catch {
    // Backend not available — return realistic mock data
    return MOCK_OWNER_SUMMARY;
  }
}
