import { apiClient } from './apiClient';
import type { RentPayment, FetchRentsParams, RentReminder } from '../types/rent';

export const MOCK_RENTS: RentPayment[] = [
  // Juin 2026
  {
    id: 'rent-juin-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-2',
    propertyName: 'Studio meublé proche campus',
    propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
    amount: 630,
    dueDate: '2026-06-05',
    status: 'payé',
    period: 'Juin 2026',
    paymentDate: '2026-06-04',
  },
  {
    id: 'rent-juin-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-4',
    propertyName: 'Maison individuelle avec jardin',
    propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
    amount: 1530,
    dueDate: '2026-06-05',
    status: 'en retard',
    period: 'Juin 2026',
  },
  {
    id: 'rent-juin-3',
    tenantId: 'tenant-3',
    tenantName: 'Marc Lefebvre',
    propertyId: 'prop-6',
    propertyName: 'Duplex de standing vue port',
    propertyAddress: '8 Rue de la Paix, 06000 Nice',
    amount: 2280,
    dueDate: '2026-06-05',
    status: 'impayé',
    period: 'Juin 2026',
  },
  {
    id: 'rent-juin-4',
    tenantId: 'tenant-4',
    tenantName: 'Sophie Moreau',
    propertyId: 'prop-10',
    propertyName: 'Appartement T2 cosy',
    propertyAddress: '12 Rue des Hallebardes, 67000 Strasbourg',
    amount: 735,
    dueDate: '2026-06-05',
    status: 'en retard',
    period: 'Juin 2026',
  },
  {
    id: 'rent-juin-5',
    tenantId: 'tenant-5',
    tenantName: 'Pierre Durand',
    propertyId: 'prop-12',
    propertyName: 'Loft industriel grand volume',
    propertyAddress: '5 Grand Rue, 38000 Grenoble',
    amount: 1910,
    dueDate: '2026-06-05',
    status: 'en retard',
    period: 'Juin 2026',
  },

  // Mai 2026
  {
    id: 'rent-mai-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-2',
    propertyName: 'Studio meublé proche campus',
    propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
    amount: 630,
    dueDate: '2026-05-05',
    status: 'payé',
    period: 'Mai 2026',
    paymentDate: '2026-05-05',
  },
  {
    id: 'rent-mai-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-4',
    propertyName: 'Maison individuelle avec jardin',
    propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
    amount: 1530,
    dueDate: '2026-05-05',
    status: 'payé',
    period: 'Mai 2026',
    paymentDate: '2026-05-03',
  },
  {
    id: 'rent-mai-3',
    tenantId: 'tenant-3',
    tenantName: 'Marc Lefebvre',
    propertyId: 'prop-6',
    propertyName: 'Duplex de standing vue port',
    propertyAddress: '8 Rue de la Paix, 06000 Nice',
    amount: 2280,
    dueDate: '2026-05-05',
    status: 'impayé',
    period: 'Mai 2026',
  },
  {
    id: 'rent-mai-4',
    tenantId: 'tenant-4',
    tenantName: 'Sophie Moreau',
    propertyId: 'prop-10',
    propertyName: 'Appartement T2 cosy',
    propertyAddress: '12 Rue des Hallebardes, 67000 Strasbourg',
    amount: 735,
    dueDate: '2026-05-05',
    status: 'payé',
    period: 'Mai 2026',
    paymentDate: '2026-05-05',
  },
  {
    id: 'rent-mai-5',
    tenantId: 'tenant-5',
    tenantName: 'Pierre Durand',
    propertyId: 'prop-12',
    propertyName: 'Loft industriel grand volume',
    propertyAddress: '5 Grand Rue, 38000 Grenoble',
    amount: 1910,
    dueDate: '2026-05-05',
    status: 'payé',
    period: 'Mai 2026',
    paymentDate: '2026-05-04',
  },

  // Avril 2026
  {
    id: 'rent-avril-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-2',
    propertyName: 'Studio meublé proche campus',
    propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
    amount: 630,
    dueDate: '2026-04-05',
    status: 'payé',
    period: 'Avril 2026',
    paymentDate: '2026-04-05',
  },
  {
    id: 'rent-avril-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-4',
    propertyName: 'Maison individuelle avec jardin',
    propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
    amount: 1530,
    dueDate: '2026-04-05',
    status: 'payé',
    period: 'Avril 2026',
    paymentDate: '2026-04-05',
  },
  {
    id: 'rent-avril-3',
    tenantId: 'tenant-3',
    tenantName: 'Marc Lefebvre',
    propertyId: 'prop-6',
    propertyName: 'Duplex de standing vue port',
    propertyAddress: '8 Rue de la Paix, 06000 Nice',
    amount: 2280,
    dueDate: '2026-04-05',
    status: 'payé',
    period: 'Avril 2026',
    paymentDate: '2026-04-06',
  },
];

export async function fetchRents(params: FetchRentsParams = {}): Promise<RentPayment[]> {
  try {
    const response = await apiClient.get<RentPayment[]>('/rents', { params });
    return response.data;
  } catch {
    // Fallback: local filtering & sorting
    await new Promise((resolve) => setTimeout(resolve, 200));

    let filtered = [...MOCK_RENTS];

    // Filter by status
    if (params.status && params.status !== 'all') {
      filtered = filtered.filter((r) => r.status === params.status);
    }

    // Filter by property
    if (params.propertyId) {
      filtered = filtered.filter((r) => r.propertyId === params.propertyId);
    }

    // Filter by period
    if (params.period) {
      filtered = filtered.filter((r) => r.period === params.period);
    }

    // Sorting by dueDate
    if (params.sortBy === 'dueDate') {
      const order = params.sortOrder || 'asc';
      filtered.sort((a, b) => {
        const timeA = new Date(a.dueDate).getTime();
        const timeB = new Date(b.dueDate).getTime();
        return order === 'asc' ? timeA - timeB : timeB - timeA;
      });
    }

    return filtered;
  }
}

export async function updateRentStatus(
  paymentId: string,
  status: 'payé' | 'en retard' | 'impayé',
  paymentDetails?: {
    amountPaid?: number;
    paymentMethod?: string;
    paymentDate?: string;
    comment?: string;
  },
): Promise<RentPayment> {
  try {
    const response = await apiClient.put<RentPayment>(`/rents/${paymentId}/status`, {
      status,
      ...paymentDetails,
    });
    return response.data;
  } catch {
    // Fallback: mutate local database
    const payment = MOCK_RENTS.find((r) => r.id === paymentId);
    if (!payment) {
      throw new Error('Paiement non trouvé');
    }

    payment.status = status;
    if (status === 'payé') {
      payment.paymentDate = paymentDetails?.paymentDate || new Date().toISOString().split('T')[0];
      payment.paymentMethod = paymentDetails?.paymentMethod || 'Virement bancaire';
      payment.amountPaid = paymentDetails?.amountPaid ?? payment.amount;
      payment.comment = paymentDetails?.comment;
    } else {
      delete payment.paymentDate;
      delete payment.paymentMethod;
      delete payment.amountPaid;
      delete payment.comment;
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
    return payment;
  }
}

// Reminders local database
export const MOCK_REMINDERS: RentReminder[] = [
  {
    id: 'reminder-1',
    rentId: 'rent-juin-2', // Alice Martin, en retard
    type: 'simple',
    date: '2026-06-10',
    status: 'reçu',
  },
  {
    id: 'reminder-2',
    rentId: 'rent-mai-2', // Alice Martin, impayé
    type: 'simple',
    date: '2026-05-10',
    status: 'reçu',
  },
  {
    id: 'reminder-3',
    rentId: 'rent-mai-2', // Alice Martin, impayé
    type: 'mise_en_demeure',
    date: '2026-05-20',
    status: 'envoyé',
  },
];

export async function fetchReminders(rentId: string): Promise<RentReminder[]> {
  try {
    const response = await apiClient.get<RentReminder[]>(`/rents/${rentId}/reminders`);
    return response.data;
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return MOCK_REMINDERS.filter((r) => r.rentId === rentId);
  }
}

export async function createReminder(reminder: Omit<RentReminder, 'id'>): Promise<RentReminder> {
  try {
    const response = await apiClient.post<RentReminder>(
      `/rents/${reminder.rentId}/reminders`,
      reminder,
    );
    return response.data;
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const newReminder: RentReminder = {
      id: `reminder-${Date.now()}`,
      ...reminder,
    };
    MOCK_REMINDERS.push(newReminder);
    return newReminder;
  }
}

export async function updateReminderStatus(
  id: string,
  status: 'envoyé' | 'reçu' | 'payé',
): Promise<RentReminder> {
  try {
    const response = await apiClient.put<RentReminder>(`/reminders/${id}/status`, { status });
    return response.data;
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const reminder = MOCK_REMINDERS.find((r) => r.id === id);
    if (!reminder) {
      throw new Error('Relance non trouvée');
    }
    reminder.status = status;
    return reminder;
  }
}
