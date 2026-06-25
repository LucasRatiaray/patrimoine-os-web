// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import EmailVerificationPage from './EmailVerificationPage';
import { apiClient } from '../../services/apiClient';

vi.mock('../../store/themeStore', () => ({
  useThemeStore: () => ({ theme: 'light' }),
}));

const onNavigateToLogin = vi.fn();

describe('EmailVerificationPage Component', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    onNavigateToLogin.mockClear();
  });

  it('shows verifying state when a token is present and API is pending', () => {
    // Simulate URL with a token
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '?token=valid-token-123' },
      writable: true,
    });

    // Make the API call hang (never resolve during this test)
    vi.spyOn(apiClient, 'post').mockReturnValue(new Promise(() => {}));

    render(<EmailVerificationPage onNavigateToLogin={onNavigateToLogin} />);

    expect(screen.getByText(/Vérification en cours/i)).toBeDefined();
  });

  it('shows success state when API confirms the token', async () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '?token=valid-token-abc' },
      writable: true,
    });

    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: {} });

    render(<EmailVerificationPage onNavigateToLogin={onNavigateToLogin} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /E-mail vérifié/i })).toBeDefined();
    });

    expect(screen.getByRole('button', { name: /Se connecter/i })).toBeDefined();
  });

  it('shows error state when API returns 400 (invalid or expired token)', async () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '?token=expired-token' },
      writable: true,
    });

    vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: {
        status: 400,
        data: { message: 'Le token est invalide ou a expiré.' },
      },
    });

    render(<EmailVerificationPage onNavigateToLogin={onNavigateToLogin} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Lien invalide ou expiré/i })).toBeDefined();
    });

    expect(screen.getByText(/Le token est invalide ou a expiré/i)).toBeDefined();
    expect(screen.getByText(/24 heures/i)).toBeDefined();
  });

  it('shows no-token state when URL has no token param', () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '' },
      writable: true,
    });

    // No API call should be made
    const apiSpy = vi.spyOn(apiClient, 'post');

    render(<EmailVerificationPage onNavigateToLogin={onNavigateToLogin} />);

    expect(screen.getByRole('heading', { name: /Lien manquant/i })).toBeDefined();
    expect(apiSpy).not.toHaveBeenCalled();
  });

  it('shows error state on network failure', async () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '?token=some-token' },
      writable: true,
    });

    vi.spyOn(apiClient, 'post').mockRejectedValue(new Error('Network Error'));

    render(<EmailVerificationPage onNavigateToLogin={onNavigateToLogin} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Lien invalide ou expiré/i })).toBeDefined();
    });

    expect(screen.getByText(/erreur réseau/i)).toBeDefined();
  });

  it('calls onNavigateToLogin when back button is clicked', async () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '' },
      writable: true,
    });

    render(<EmailVerificationPage onNavigateToLogin={onNavigateToLogin} />);

    const backBtn = screen.getByRole('button', { name: /Retour à la connexion/i });
    backBtn.click();

    expect(onNavigateToLogin).toHaveBeenCalledOnce();
  });
});
