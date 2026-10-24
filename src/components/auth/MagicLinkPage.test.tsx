// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import MagicLinkPage from './MagicLinkPage';
import { useAuthStore } from '../../store/authStore';
import { apiClient } from '../../services/apiClient';

describe('MagicLinkPage Component', () => {
  const defaultProps = {
    onLoginSuccess: vi.fn(),
    onNavigateToLogin: vi.fn(),
  };

  beforeEach(() => {
    useAuthStore.getState().logout();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('displays missing link message when no token is in URL', async () => {
    // URL without ?token=
    delete (window as unknown as { location: unknown }).location;
    window.location = new URL('http://localhost:5173/magic-link') as unknown as Location;

    render(<MagicLinkPage {...defaultProps} />);

    expect(screen.getByRole('heading', { name: /Lien manquant/i })).toBeDefined();
    expect(
      screen.getByText(/Aucun jeton de connexion n'a été trouvé dans l'adresse/i),
    ).toBeDefined();
  });

  it('automatically verifies token and logs user in on mount', async () => {
    delete (window as unknown as { location: unknown }).location;
    window.location = new URL('http://localhost:5173/magic-link?token=valid_test_token') as unknown as Location;

    const mockPost = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        accessToken: 'mock_access_token',
        refreshToken: 'mock_refresh_token',
        user: {
          id: 'usr_test_1',
          email: 'magic@example.com',
          firstName: 'Alice',
          lastName: 'Wonderland',
          role: 'OWNER',
          emailVerifiedAt: '2026-10-24T18:00:00Z',
          twoFactorEnabled: false,
        },
      },
    });

    render(<MagicLinkPage {...defaultProps} />);

    // Shows verifying initially
    expect(screen.getByText(/Connexion magique en cours/i)).toBeDefined();

    // After resolution
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Connexion réussie !/i })).toBeDefined();
    });

    expect(mockPost).toHaveBeenCalledWith('/auth/magic-link/verify', {
      token: 'valid_test_token',
      twoFactorCode: undefined,
    });

    // Zustand store should be populated
    const storedUser = useAuthStore.getState().user;
    expect(storedUser).not.toBeNull();
    expect(storedUser?.email).toBe('magic@example.com');
    expect(useAuthStore.getState().accessToken).toBe('mock_access_token');
  });

  it('displays error state when token verification fails', async () => {
    delete (window as unknown as { location: unknown }).location;
    window.location = new URL('http://localhost:5173/magic-link?token=expired_token') as unknown as Location;

    vi.spyOn(apiClient, 'post').mockRejectedValueOnce({
      response: {
        status: 400,
        data: {
          message: 'Le lien magique est invalide ou a expiré.',
        },
      },
    });

    render(<MagicLinkPage {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Lien invalide ou expiré/i })).toBeDefined();
      expect(screen.getByText(/Le lien magique est invalide ou a expiré/i)).toBeDefined();
    });
  });

  it('prompts for 2FA TOTP code when user has two-factor enabled', async () => {
    delete (window as unknown as { location: unknown }).location;
    window.location = new URL('http://localhost:5173/magic-link?token=valid_token_with_2fa') as unknown as Location;

    // First call prompts 2FA
    const mockPost = vi.spyOn(apiClient, 'post').mockRejectedValueOnce({
      response: {
        status: 401,
        data: {
          code: 'TWO_FACTOR_REQUIRED',
          message: 'Code d’authentification à deux facteurs requis.',
        },
      },
    });

    render(<MagicLinkPage {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Double Authentification/i })).toBeDefined();
      expect(screen.getByPlaceholderText('123456')).toBeDefined();
    });

    // Mock second call with TOTP code
    mockPost.mockResolvedValueOnce({
      data: {
        accessToken: 'access_with_2fa',
        refreshToken: 'refresh_with_2fa',
        user: {
          id: 'usr_2fa',
          email: 'secure@example.com',
          firstName: 'Bob',
          lastName: 'Security',
          role: 'ADMIN',
          twoFactorEnabled: true,
        },
      },
    });

    const totpInput = screen.getByPlaceholderText('123456');
    fireEvent.change(totpInput, { target: { value: '654321' } });

    const submitBtn = screen.getByRole('button', { name: /Valider et me connecter/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Connexion réussie !/i })).toBeDefined();
    });

    expect(mockPost).toHaveBeenLastCalledWith('/auth/magic-link/verify', {
      token: 'valid_token_with_2fa',
      twoFactorCode: '654321',
    });
    expect(useAuthStore.getState().user?.email).toBe('secure@example.com');
  });

  it('calls onNavigateToLogin when clicking back button', async () => {
    delete (window as unknown as { location: unknown }).location;
    window.location = new URL('http://localhost:5173/magic-link') as unknown as Location;

    const onNavigateToLogin = vi.fn();
    render(<MagicLinkPage {...defaultProps} onNavigateToLogin={onNavigateToLogin} />);

    const backBtn = screen.getByRole('button', { name: /Retour à la page de connexion/i });
    fireEvent.click(backBtn);

    expect(onNavigateToLogin).toHaveBeenCalledOnce();
  });
});
