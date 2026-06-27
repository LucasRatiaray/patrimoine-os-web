import type { Tenant } from '../types/tenant';

export const MOCK_TENANTS: Tenant[] = [
  {
    id: 'tenant-1',
    firstName: 'Alice',
    lastName: 'Martin',
    email: 'alice.martin@email.com',
    phone: '06 12 34 56 78',
    status: 'active',
    activeLease: {
      propertyId: 'prop-2',
      propertyName: 'Studio meublé proche campus',
      propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
      monthlyRent: 580,
      charges: 50,
      leaseStart: '2025-09-15',
      leaseDuration: '1 an (renouvelable)',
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
      propertyName: 'Maison individuelle avec jardin',
      propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
      monthlyRent: 1450,
      charges: 80,
      leaseStart: '2025-12-01',
      leaseDuration: '3 ans (vide)',
    },
    previousLeases: [
      {
        propertyId: 'prop-1',
        propertyName: 'Appartement T3 centre-ville',
        leaseStart: '2024-01-01',
        leaseEnd: '2025-11-30',
      },
    ],
  },
  {
    id: 'tenant-3',
    firstName: 'Marc',
    lastName: 'Lefebvre',
    email: 'marc.lefebvre@email.com',
    phone: '07 23 45 67 89',
    status: 'active',
    activeLease: {
      propertyId: 'prop-6',
      propertyName: 'Duplex de standing vue port',
      propertyAddress: '8 Rue de la Paix, 06000 Nice',
      monthlyRent: 2100,
      charges: 180,
      leaseStart: '2025-08-01',
      leaseDuration: '3 ans (vide)',
    },
    previousLeases: [],
  },
  {
    id: 'tenant-4',
    firstName: 'Sophie',
    lastName: 'Moreau',
    email: 'sophie.moreau@email.com',
    phone: '06 87 65 43 21',
    status: 'active',
    activeLease: {
      propertyId: 'prop-10',
      propertyName: 'Appartement T2 cosy',
      propertyAddress: '12 Rue des Hallebardes, 67000 Strasbourg',
      monthlyRent: 680,
      charges: 55,
      leaseStart: '2025-12-15',
      leaseDuration: '1 an (meublé)',
    },
    previousLeases: [],
  },
  {
    id: 'tenant-5',
    firstName: 'Pierre',
    lastName: 'Durand',
    email: 'pierre.durand@email.com',
    phone: '06 54 32 10 98',
    status: 'active',
    activeLease: {
      propertyId: 'prop-12',
      propertyName: 'Loft industriel grand volume',
      propertyAddress: '5 Grand Rue, 38000 Grenoble',
      monthlyRent: 1800,
      charges: 110,
      leaseStart: '2025-11-01',
      leaseDuration: '3 ans (vide)',
    },
    previousLeases: [],
  },
  {
    id: 'tenant-6',
    firstName: 'Marie',
    lastName: 'Dubois',
    email: 'marie.dubois@email.com',
    phone: '07 99 88 77 66',
    status: 'inactive',
    previousLeases: [
      {
        propertyId: 'prop-5',
        propertyName: 'Appartement T2 calme',
        leaseStart: '2023-05-01',
        leaseEnd: '2025-05-01',
      },
    ],
  },
];

export async function fetchTenants(search?: string): Promise<Tenant[]> {
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 200));

  if (!search) return MOCK_TENANTS;

  const q = search.toLowerCase();
  return MOCK_TENANTS.filter(
    (t) =>
      t.firstName.toLowerCase().includes(q) ||
      t.lastName.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      t.activeLease?.propertyName.toLowerCase().includes(q),
  );
}
