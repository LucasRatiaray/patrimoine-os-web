/** Statut calculé par l'API à partir de la date d'échéance et du paiement. */
export type RentStatus = 'payé' | 'à venir' | 'en retard' | 'impayé';

/** Statuts acceptés en écriture : « payé » enregistre, les autres annulent le paiement. */
export type RecordableRentStatus = 'payé' | 'en retard' | 'impayé';

export interface RentPayment {
  id: string;
  leaseId?: string;
  tenantId: string;
  tenantName: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  /** Loyer + charges */
  amount: number;
  /** Part des charges incluse dans le montant (quittance) */
  charges?: number;
  dueDate: string; // YYYY-MM-DD
  status: RentStatus;
  period: string; // ex. « Juin 2026 »
  periodKey?: string; // ex. « 2026-06 »
  daysOverdue?: number;
  paymentDate?: string; // YYYY-MM-DD
  paymentMethod?: string;
  amountPaid?: number;
  comment?: string;
}

export interface FetchRentsParams {
  status?: 'all' | RentStatus;
  propertyId?: string;
  tenantId?: string;
  /** Mois au format AAAA-MM */
  period?: string;
  sortOrder?: 'asc' | 'desc';
}

export type ReminderType = 'simple' | 'mise_en_demeure';
export type ReminderStatus = 'envoyé' | 'reçu' | 'payé';

export interface RentReminder {
  id: string;
  rentId: string;
  type: ReminderType;
  date: string; // YYYY-MM-DD
  status: ReminderStatus;
  /** Faux si l'e-mail n'a pas pu être envoyé */
  emailDelivered?: boolean;
}
