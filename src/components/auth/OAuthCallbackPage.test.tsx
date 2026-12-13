// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import OAuthCallbackPage from './OAuthCallbackPage';
import GoogleSignInButton from './GoogleSignInButton';
import { completeGoogleSignIn, fetchAuthProviders } from '../../services/googleAuthService';
import { useAuthStore } from '../../store/authStore';
import type { User } from '../../types/api';

vi.mock('../../services/googleAuthService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/googleAuthService')>();
  return { ...actual, completeGoogleSignIn: vi.fn(), fetchAuthProviders: vi.fn() };
});

const user: User = {
  id: 'user-1',
  email: 'lea@gmail.com',
  firstName: 'Léa',
  lastName: 'Martin',
  role: 'OWNER',
  status: 'ACTIVE',
  isEmailVerified: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const openCallback = (fragment: string) => {
  window.history.replaceState(null, '', `/oauth/callback#${fragment}`);
  const onLoginSuccess = vi.fn();
  render(<OAuthCallbackPage onLoginSuccess={onLoginSuccess} onNavigateToLogin={vi.fn()} />);
  return onLoginSuccess;
};

describe('OAuthCallbackPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().logout();
  });

  afterEach(() => {
    cleanup();
  });

  it('exchanges the ticket once, opens the session and clears it from the URL', async () => {
    vi.mocked(completeGoogleSignIn).mockResolvedValue({ user, accessToken: 'access' });
    const onLoginSuccess = openCallback('ticket=tkt-1');

    await waitFor(() => expect(onLoginSuccess).toHaveBeenCalled());
    expect(completeGoogleSignIn).toHaveBeenCalledTimes(1);
    expect(completeGoogleSignIn).toHaveBeenCalledWith('tkt-1', undefined);
    expect(useAuthStore.getState().user?.email).toBe('lea@gmail.com');
    expect(window.location.hash).toBe('');
  });

  it('asks for the TOTP code when two-factor authentication is on', async () => {
    vi.mocked(completeGoogleSignIn)
      .mockRejectedValueOnce({ response: { data: { code: 'TWO_FACTOR_REQUIRED' } } })
      .mockResolvedValueOnce({ user, accessToken: 'access' });
    const onLoginSuccess = openCallback('ticket=tkt-2');

    const input = await screen.findByLabelText(/Code TOTP/i);
    fireEvent.change(input, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /Valider et me connecter/i }));

    await waitFor(() => expect(onLoginSuccess).toHaveBeenCalled());
    expect(completeGoogleSignIn).toHaveBeenLastCalledWith('tkt-2', '123456');
  });

  it('explains provider errors without calling the API', async () => {
    openCallback('error=ACCESS_DENIED');

    expect((await screen.findByRole('alert')).textContent).toBe('Connexion Google annulée.');
    expect(completeGoogleSignIn).not.toHaveBeenCalled();
  });

  it('offers to create the account when the Google account is unknown', async () => {
    openCallback('error=ACCOUNT_NOT_FOUND');

    expect(await screen.findByRole('heading', { name: 'Créer votre compte' })).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
    const owner = screen.getByRole('link', { name: /Je suis propriétaire/ });
    const tenant = screen.getByRole('link', { name: /Je suis locataire/ });
    expect(owner.getAttribute('href')).toMatch(/\/auth\/google\?role=owner$/);
    expect(tenant.getAttribute('href')).toMatch(/\/auth\/google\?role=tenant$/);
    expect(completeGoogleSignIn).not.toHaveBeenCalled();
  });
});

describe('GoogleSignInButton', () => {
  afterEach(() => {
    cleanup();
  });

  it('links to the API with the chosen role when Google is enabled', async () => {
    vi.mocked(fetchAuthProviders).mockResolvedValue({ google: true });
    render(<GoogleSignInButton role="OWNER" />);

    const link = await screen.findByRole('link', { name: /Continuer avec Google/i });
    expect(link.getAttribute('href')).toMatch(/\/auth\/google\?role=owner$/);
  });

  it('is hidden when Google is not configured', async () => {
    vi.mocked(fetchAuthProviders).mockResolvedValue({ google: false });
    render(<GoogleSignInButton />);

    await waitFor(() => expect(fetchAuthProviders).toHaveBeenCalled());
    expect(screen.queryByRole('link')).toBeNull();
  });
});
