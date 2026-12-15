// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RentPayment } from '../types/rent';
import type { PortalLease } from '../types/tenantPortal';
import { fetchAdminUsers } from './adminService';
import { apiClient } from './apiClient';
import { getApiErrorMessage } from './apiError';
import { completeGoogleSignIn, fetchAuthProviders, googleSignInUrl } from './googleAuthService';
import { updateRentStatus } from './rentService';
import { landlordOf } from './tenantPortalService';

beforeEach(() => vi.restoreAllMocks());

describe('loyers', () => {
  it('ne joint les détails du paiement que pour un loyer payé', async () => {
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: {} });
    const details = { amountPaid: 800, paymentMethod: 'Chèque' };
    await updateRentStatus('r1', 'payé', details);
    await updateRentStatus('r1', 'impayé', details);

    expect(put.mock.calls.map(([, body]) => body)).toEqual([
      { status: 'payé', ...details },
      { status: 'impayé' },
    ]);
  });

  it('retrouve le bailleur du bail concerné, sinon celui du premier bail', () => {
    const leases = [
      { leaseId: 'l1', ownerName: 'Jean Dupont', ownerEmail: 'jean@example.com' },
      { leaseId: 'l2', ownerName: 'Zoé Petit', ownerEmail: 'zoe@example.com' },
    ] as PortalLease[];
    expect(landlordOf({ leaseId: 'l2' } as RentPayment, leases).name).toBe('Zoé Petit');
    expect(landlordOf({ leaseId: 'inconnu' } as RentPayment, leases).name).toBe('Jean Dupont');
    expect(landlordOf({} as RentPayment, [])).toEqual({ name: '', email: '' });
  });
});

describe('administration', () => {
  it('n’envoie pas les filtres vides', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: {} });
    await fetchAdminUsers({ search: '', page: 2 });
    expect(get).toHaveBeenCalledWith('/admin/users', { params: { page: 2 } });
  });
});

describe('connexion Google', () => {
  it('masque le bouton si l’API ne répond pas', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('Network Error'));
    await expect(fetchAuthProviders()).resolves.toEqual({ google: false });
  });

  it('précise le rôle seulement à l’inscription', () => {
    expect(googleSignInUrl()).toMatch(/\/auth\/google$/);
    expect(googleSignInUrl('TENANT')).toMatch(/\/auth\/google\?role=tenant$/);
  });

  it('convertit le compte reçu au format du site', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        accessToken: 'jeton',
        user: { id: 'u1', email: 'a@b.fr', firstName: 'A', lastName: 'B', role: 'owner' },
      },
    });
    const session = await completeGoogleSignIn('ticket', '');

    expect(post).toHaveBeenCalledWith('/auth/google/complete', {
      ticket: 'ticket',
      twoFactorCode: undefined,
    });
    expect(session.accessToken).toBe('jeton');
    expect(session.user).toMatchObject({ role: 'OWNER', twoFactorEnabled: false });
  });
});

describe('getApiErrorMessage', () => {
  const failure = (message?: unknown) => ({ response: { data: { message } } });
  it.each([
    ['le message de l’API', failure('Bail introuvable.'), 'Bail introuvable.'],
    [
      'les erreurs de validation réunies',
      failure(['Nom requis.', 'Loyer requis.']),
      'Nom requis. Loyer requis.',
    ],
    ['le texte par défaut sans message', failure(), 'Échec.'],
    [
      'une panne réseau',
      new Error('Network Error'),
      'Serveur injoignable. Vérifiez votre connexion et réessayez.',
    ],
  ])('affiche %s', (_cas, error, expected) => {
    expect(getApiErrorMessage(error, 'Échec.')).toBe(expected);
  });
});
