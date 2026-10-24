// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import LoginPage from './LoginPage';
import { useAuthStore } from '../../store/authStore';
import { apiClient } from '../../services/apiClient';

// Mock themeStore so we don't depend on actual Zustand theme values
vi.mock('../../store/themeStore', () => ({
  useThemeStore: () => ({
    theme: 'light',
  }),
}));

const defaultProps = {
  onLoginSuccess: vi.fn(),
  onNavigateToRegister: vi.fn(),
  onNavigateToForgotPassword: vi.fn(),
};

describe('LoginPage Component', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    vi.restoreAllMocks();
    // Default spy to mockRejectedValue to simulate offline or no backend
    vi.spyOn(apiClient, 'post').mockRejectedValue(new Error('Network Error'));
  });

  afterEach(() => {
    cleanup();
  });

  it('renders login form inputs and se connecter button by default', () => {
    render(<LoginPage {...defaultProps} />);

    expect(screen.getByRole('heading', { name: /^Connexion$/i })).toBeDefined();
    expect(screen.getByLabelText(/Adresse e-mail/i)).toBeDefined();
    expect(screen.getByLabelText(/Mot de passe/i)).toBeDefined();
    expect(screen.getByRole('button', { name: /^Se connecter$/i })).toBeDefined();
  });

  it('displays form errors when submitting empty inputs', () => {
    render(<LoginPage {...defaultProps} />);

    const submitBtn = screen.getByRole('button', { name: /^Se connecter$/i });
    fireEvent.click(submitBtn);

    expect(screen.getByText(/L'adresse e-mail est requise/i)).toBeDefined();
    expect(screen.getByText(/Le mot de passe est requis/i)).toBeDefined();
  });

  it('calls onNavigateToForgotPassword when clicking forgot password link', () => {
    const onNavigateToForgotPassword = vi.fn();
    render(<LoginPage {...defaultProps} onNavigateToForgotPassword={onNavigateToForgotPassword} />);

    const forgotPasswordBtn = screen.getByRole('button', { name: /Mot de passe oublié/i });
    fireEvent.click(forgotPasswordBtn);

    expect(onNavigateToForgotPassword).toHaveBeenCalledOnce();
  });

  it('calls onNavigateToRegister when clicking create account link', () => {
    const onNavigateToRegister = vi.fn();
    render(<LoginPage {...defaultProps} onNavigateToRegister={onNavigateToRegister} />);

    const registerBtn = screen.getByRole('button', { name: /Créer un compte/i });
    fireEvent.click(registerBtn);

    expect(onNavigateToRegister).toHaveBeenCalledOnce();
  });

  it('triggers login error alert with invalid credentials', async () => {
    render(<LoginPage {...defaultProps} />);

    const emailInput = screen.getByLabelText(/Adresse e-mail/i);
    const passwordInput = screen.getByLabelText(/Mot de passe/i);

    fireEvent.change(emailInput, { target: { value: 'wrong@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'WrongPassword' } });

    const submitBtn = screen.getByRole('button', { name: /^Se connecter$/i });
    fireEvent.click(submitBtn);

    // Error alert should be displayed
    const errorAlert = await screen.findByText(/Identifiants incorrects/i);
    expect(errorAlert).toBeDefined();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('triggers suspended account error for blocked user logins', async () => {
    render(<LoginPage {...defaultProps} />);

    const emailInput = screen.getByLabelText(/Adresse e-mail/i);
    const passwordInput = screen.getByLabelText(/Mot de passe/i);

    fireEvent.change(emailInput, { target: { value: 'blocked@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Password123!' } });

    const submitBtn = screen.getByRole('button', { name: /^Se connecter$/i });
    fireEvent.click(submitBtn);

    // Error alert for suspended accounts should be visible
    const errorAlert = await screen.findByText(/Ce compte est suspendu/i);
    expect(errorAlert).toBeDefined();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('authenticates active mock users and calls success callback', async () => {
    const successSpy = vi.fn();
    render(<LoginPage {...defaultProps} onLoginSuccess={successSpy} />);

    const emailInput = screen.getByLabelText(/Adresse e-mail/i);
    const passwordInput = screen.getByLabelText(/Mot de passe/i);

    fireEvent.change(emailInput, { target: { value: 'owner@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Password123!' } });

    const submitBtn = screen.getByRole('button', { name: /^Se connecter$/i });
    fireEvent.click(submitBtn);

    // It should log in successfully
    await waitFor(() => {
      expect(successSpy).toHaveBeenCalled();
    });
    expect(useAuthStore.getState().user).not.toBeNull();
    expect(useAuthStore.getState().user?.role).toBe('OWNER');
    expect(useAuthStore.getState().user?.firstName).toBe('Jean');
  });

  it('switches to 2FA step when backend returns TWO_FACTOR_REQUIRED', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: {
        status: 401,
        data: {
          code: 'TWO_FACTOR_REQUIRED',
          message: 'Code d’authentification à deux facteurs requis.',
        },
      },
    });

    render(<LoginPage {...defaultProps} />);

    fireEvent.change(screen.getByLabelText(/Adresse e-mail/i), {
      target: { value: 'teest123@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Mot de passe/i), {
      target: { value: 'MySecretPassword123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^Se connecter$/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Double Authentification/i })).toBeDefined();
      expect(screen.getByPlaceholderText('123456')).toBeDefined();
    });
  });

  it('switches to magic link tab and shows magic link request form', () => {
    render(<LoginPage {...defaultProps} />);

    const magicTab = screen.getByRole('tab', { name: /Lien magique/i });
    fireEvent.click(magicTab);

    expect(screen.getByRole('button', { name: /Envoyer mon lien magique/i })).toBeDefined();
    expect(screen.queryByLabelText(/Mot de passe/i)).toBeNull();
  });

  it('requests magic link and displays sent confirmation card', async () => {
    const mockPost = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: { message: 'Lien magique envoyé' },
    });

    render(<LoginPage {...defaultProps} />);

    // Switch to magic link mode
    fireEvent.click(screen.getByRole('tab', { name: /Lien magique/i }));

    const emailInput = screen.getByLabelText(/Adresse e-mail/i);
    fireEvent.change(emailInput, { target: { value: 'magicuser@example.com' } });

    const sendBtn = screen.getByRole('button', { name: /Envoyer mon lien magique/i });
    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/auth/magic-link/request', {
        email: 'magicuser@example.com',
      });
      expect(screen.getByRole('heading', { name: /Lien magique envoyé !/i })).toBeDefined();
      expect(screen.getByText(/magicuser@example\.com/i)).toBeDefined();
    });
  });
});

