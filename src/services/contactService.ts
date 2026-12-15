import { apiClient } from './apiClient';
import { getApiErrorMessage } from './apiError';

export const CONTACT_SUBJECTS = [
  { value: 'rgpd', label: 'Exercice des droits RGPD (Portabilité / Suppression)' },
  { value: 'technique', label: 'Support technique & accès aux services' },
  { value: 'gestion', label: 'Question sur les baux ou les quittances' },
  { value: 'autre', label: 'Autre demande' },
] as const;

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number]['value'];

export interface ContactMessage {
  name: string;
  email: string;
  subject: ContactSubject;
  message: string;
}

/** Limites appliquées par l'API. */
export const CONTACT_LIMITS = { name: 100, messageMin: 10, messageMax: 5000 } as const;

/** Transmet le message à l'équipe par e-mail (échoue si l'e-mail n'est pas parti). */
export async function sendContactMessage(message: ContactMessage): Promise<void> {
  await apiClient.post('/contact', message);
}

export function contactErrorMessage(error: unknown): string {
  const status = (error as { response?: { status?: number } }).response?.status;
  if (status === 429) {
    return 'Vous avez envoyé plusieurs messages récemment. Réessayez dans une heure.';
  }
  return getApiErrorMessage(error, 'Votre message n’a pas pu être envoyé. Réessayez plus tard.');
}
