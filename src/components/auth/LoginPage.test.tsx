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

  const submitCredentials = (email: string, password: string) => {
    fireEvent.change(screen.getByLabelText(/Adresse e-mail/i), { target: { value: email } });
    fireEvent.change(screen.getByLabelText(/Mot de passe/i), { target: { value: password } });
    fireEvent.click(screen.getByRole('button', { name: /^Se connecter$/i }));
  };

  it('shows the API error message for invalid credentials', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: { status: 401, data: { message: 'Identifiants invalides.' } },
    });
    render(<LoginPage {...defaultProps} />);

    submitCredentials('wrong@example.com', 'WrongPassword');

    expect(await screen.findByText(/Identifiants invalides/i)).toBeDefined();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('shows the API error message for a suspended account', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: { status: 403, data: { message: "Ce compte n'est pas actif." } },
    });
    render(<LoginPage {...defaultProps} />);

    submitCredentials('blocked@example.com', 'Password123!');

    expect(await screen.findByText(/Ce compte n'est pas actif/i)).toBeDefined();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('never logs in with demo accounts when the server is unreachable', async () => {
    // beforeEach : apiClient.post rejette avec une erreur réseau
    const successSpy = vi.fn();
    render(<LoginPage {...defaultProps} onLoginSuccess={successSpy} />);

    submitCredentials('owner@example.com', 'Password123!');

    expect(await screen.findByText(/Serveur injoignable/i)).toBeDefined();
    expect(successSpy).not.toHaveBeenCalled();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('logs in with the token and profile returned by the API', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { accessToken: 'access-token' } });
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        id: 'user-1',
        email: 'owner@example.com',
        firstName: 'Jean',
        lastName: 'Proprio',
        role: 'owner',
        emailVerifiedAt: '2026-01-01T00:00:00.000Z',
        twoFactorEnabled: false,
      },
    });
    const successSpy = vi.fn();
    render(<LoginPage {...defaultProps} onLoginSuccess={successSpy} />);

    submitCredentials('owner@example.com', 'Password123!');

    await waitFor(() => {
      expect(successSpy).toHaveBeenCalled();
    });
    expect(useAuthStore.getState().user?.role).toBe('OWNER');
    expect(useAuthStore.getState().user?.firstName).toBe('Jean');
    expect(useAuthStore.getState().accessToken).toBe('access-token');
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

  it('shows an error under the code field when the 2FA code is wrong', async () => {
    const post = vi.spyOn(apiClient, 'post').mockRejectedValueOnce({
      response: {
        status: 401,
        data: {
          code: 'TWO_FACTOR_REQUIRED',
          message: 'Code d’authentification à deux facteurs (TOTP) requis.',
        },
      },
    });

    render(<LoginPage {...defaultProps} />);
    fireEvent.change(screen.getByLabelText(/Adresse e-mail/i), {
      target: { value: 'secure@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Mot de passe/i), {
      target: { value: 'MySecretPassword123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Se connecter$/i }));
    const codeInput = await screen.findByPlaceholderText('123456');

    // Message réel de l'API, sans code d'erreur, qui contient « deux facteurs ».
    post.mockRejectedValueOnce({
      response: {
        status: 401,
        data: { message: 'Code d’authentification à deux facteurs invalide ou expiré.' },
      },
    });
    fireEvent.change(codeInput, { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: /Vérifier le code et se connecter/i }));

    expect(
      await screen.findByText('Code d’authentification à deux facteurs invalide ou expiré.'),
    ).toBeDefined();
    expect(screen.getByRole('heading', { name: /Double Authentification/i })).toBeDefined();
    expect((screen.getByPlaceholderText('123456') as HTMLInputElement).value).toBe('');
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
