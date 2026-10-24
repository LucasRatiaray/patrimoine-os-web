// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import ResetPasswordPage from './ResetPasswordPage';
import { apiClient } from '../../services/apiClient';

vi.mock('../../store/themeStore', () => ({
  useThemeStore: () => ({ theme: 'light' }),
}));

const onNavigateToLogin = vi.fn();
const onNavigateToForgotPassword = vi.fn();

describe('ResetPasswordPage Component', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    onNavigateToLogin.mockClear();
    onNavigateToForgotPassword.mockClear();
  });

  it('renders invalid link view when no token is present in URL', () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '' },
      writable: true,
    });

    render(
      <ResetPasswordPage
        onNavigateToLogin={onNavigateToLogin}
        onNavigateToForgotPassword={onNavigateToForgotPassword}
      />,
    );

    expect(screen.getByRole('heading', { name: /Lien invalide/i })).toBeDefined();
    expect(screen.getByText(/Aucun jeton de réinitialisation n'a été trouvé/i)).toBeDefined();

    const forgotBtn = screen.getByRole('button', { name: /Demander un nouveau lien/i });
    fireEvent.click(forgotBtn);
    expect(onNavigateToForgotPassword).toHaveBeenCalledOnce();
  });

  it('renders reset password form when token is present', () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '?token=valid-jwt-token&email=test%40example.com' },
      writable: true,
    });

    render(
      <ResetPasswordPage
        onNavigateToLogin={onNavigateToLogin}
        onNavigateToForgotPassword={onNavigateToForgotPassword}
      />,
    );

    expect(screen.getByRole('heading', { name: /Nouveau mot de passe/i })).toBeDefined();
    expect(screen.getByText(/test@example.com/i)).toBeDefined();
    expect(screen.getAllByPlaceholderText('••••••••••••')).toHaveLength(2);
  });

  it('shows validation errors for weak or mismatched password', async () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '?token=valid-jwt-token' },
      writable: true,
    });

    render(
      <ResetPasswordPage
        onNavigateToLogin={onNavigateToLogin}
        onNavigateToForgotPassword={onNavigateToForgotPassword}
      />,
    );

    const inputs = screen.getAllByPlaceholderText('••••••••••••');
    const passwordInput = inputs[0];
    const confirmInput = inputs[1];

    // Weak password (<12 chars)
    fireEvent.change(passwordInput, { target: { value: 'Short1!' } });
    fireEvent.change(confirmInput, { target: { value: 'Mismatch!' } });

    const submitBtn = screen.getByRole('button', { name: /Enregistrer le nouveau mot de passe/i });
    fireEvent.click(submitBtn);

    expect(
      screen.getByText(/Le mot de passe doit contenir au moins 12 caractères/i),
    ).toBeDefined();
    expect(screen.getByText(/Les mots de passe ne correspondent pas/i)).toBeDefined();
  });

  it('submits successfully and displays success message', async () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '?token=good-token-123' },
      writable: true,
    });

    const apiSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: {} });

    render(
      <ResetPasswordPage
        onNavigateToLogin={onNavigateToLogin}
        onNavigateToForgotPassword={onNavigateToForgotPassword}
      />,
    );

    const inputs = screen.getAllByPlaceholderText('••••••••••••');
    const strongPassword = 'StrongPassword123!';

    fireEvent.change(inputs[0], { target: { value: strongPassword } });
    fireEvent.change(inputs[1], { target: { value: strongPassword } });

    const submitBtn = screen.getByRole('button', { name: /Enregistrer le nouveau mot de passe/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiSpy).toHaveBeenCalledWith('/auth/reset-password', {
        token: 'good-token-123',
        password: strongPassword,
      });
      expect(screen.getByRole('heading', { name: /Mot de passe mis à jour/i })).toBeDefined();
    });

    const loginBtn = screen.getByRole('button', { name: /Se connecter maintenant/i });
    fireEvent.click(loginBtn);
    expect(onNavigateToLogin).toHaveBeenCalledOnce();
  });

  it('displays API error message when reset fails', async () => {
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '?token=expired-token-123' },
      writable: true,
    });

    vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: {
        data: { message: 'Le jeton a expiré.' },
      },
    });

    render(
      <ResetPasswordPage
        onNavigateToLogin={onNavigateToLogin}
        onNavigateToForgotPassword={onNavigateToForgotPassword}
      />,
    );

    const inputs = screen.getAllByPlaceholderText('••••••••••••');
    const strongPassword = 'StrongPassword123!';

    fireEvent.change(inputs[0], { target: { value: strongPassword } });
    fireEvent.change(inputs[1], { target: { value: strongPassword } });

    const submitBtn = screen.getByRole('button', { name: /Enregistrer le nouveau mot de passe/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Le jeton a expiré/i)).toBeDefined();
    });
  });
});
