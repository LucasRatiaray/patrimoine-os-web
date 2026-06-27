export interface RentPayment {
  id: string;
  tenantId: string;
  tenantName: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: 'payé' | 'en retard' | 'impayé';
  period: string; // e.g., "Juin 2026"
  paymentDate?: string; // YYYY-MM-DD
  paymentMethod?: string;
  amountPaid?: number;
  comment?: string;
}

export interface FetchRentsParams {
  status?: 'all' | 'payé' | 'en retard' | 'impayé';
  propertyId?: string;
  period?: string;
  sortBy?: 'dueDate';
  sortOrder?: 'asc' | 'desc';
}
