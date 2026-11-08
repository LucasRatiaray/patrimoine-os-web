import { API_URL, apiClient } from './apiClient';
import type { User, UserRole } from '../types/api';

type ApiUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  emailVerifiedAt?: string | null;
  twoFactorEnabled?: boolean;
  createdAt?: string;
};

/** Fournisseurs de connexion activés côté API (Google seulement s'il est configuré). */
export async function fetchAuthProviders(): Promise<{ google: boolean }> {
  try {
    const response = await apiClient.get<{ google: boolean }>('/auth/providers');
    return response.data;
  } catch {
    return { google: false };
  }
}

/**
 * Adresse de départ de la connexion Google (navigation complète vers l'API,
 * qui redirige vers Google). Le rôle crée le compte s'il n'existe pas encore.
 */
export function googleSignInUrl(role?: 'OWNER' | 'TENANT'): string {
  const url = new URL(`${API_URL}/auth/google`);
  if (role) url.searchParams.set('role', role.toLowerCase());
  return url.toString();
}

/** Échange le ticket du retour Google (et le code 2FA éventuel) contre la session. */
export async function completeGoogleSignIn(
  ticket: string,
  twoFactorCode?: string,
): Promise<{ user: User; accessToken: string }> {
  const response = await apiClient.post<{ accessToken: string; user: ApiUser }>(
    '/auth/google/complete',
    { ticket, twoFactorCode: twoFactorCode || undefined },
  );
  const { accessToken, user } = response.data;
  return {
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role.toUpperCase() as UserRole,
      status: 'ACTIVE',
      isEmailVerified: true,
      twoFactorEnabled: user.twoFactorEnabled ?? false,
      createdAt: user.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  };
}

/** Messages des erreurs renvoyées par l'API dans le fragment de l'URL de retour. */
export const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  ACCESS_DENIED: 'Connexion Google annulée.',
  ACCOUNT_NOT_FOUND:
    'Aucun compte PatrimoineOS n’est associé à ce compte Google. Créez votre compte en choisissant votre profil, puis « Continuer avec Google ».',
  EMAIL_NOT_VERIFIED: 'L’adresse e-mail de ce compte Google n’est pas vérifiée par Google.',
  ACCOUNT_NOT_ACTIVE: 'Ce compte n’est pas actif.',
  ACCOUNT_UNAVAILABLE:
    'Cette adresse est déjà liée à un autre compte. Connectez-vous avec votre mot de passe ou contactez le support.',
  INVALID_STATE: 'La connexion Google a expiré ou a été interrompue. Veuillez recommencer.',
  GOOGLE_ERROR: 'Google n’a pas pu confirmer votre identité. Veuillez recommencer.',
  NOT_CONFIGURED: 'La connexion Google n’est pas disponible sur cette instance.',
};
