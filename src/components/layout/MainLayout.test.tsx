// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import MainLayout from './MainLayout';
import type { User } from '../../types/api';

// Pas de connexion réelle à l'API ni au temps réel dans ces tests.
vi.mock('../../services/chatSocket', () => ({
  ensureChatConnection: vi.fn(() => Promise.resolve()),
  onChatMessage: vi.fn(() => () => undefined),
}));

vi.mock('../../services/chatService', () => ({
  UNREAD_CHANGED_EVENT: 'chat:unread-changed',
  fetchUnreadCount: vi.fn(() => Promise.resolve({ conversations: 2, messages: 3 })),
}));

const toggleTheme = vi.fn();
vi.mock('../../store/themeStore', () => ({
  useThemeStore: () => ({ theme: 'light', toggleTheme }),
}));

let currentUser: Partial<User> | null = null;
vi.mock('../../store/authStore', () => {
  const useAuthStore = () => ({ user: currentUser, logout: vi.fn() });
  useAuthStore.getState = () => ({ user: currentUser, refreshToken: null, setUser: vi.fn() });
  return { useAuthStore };
});

// Les modales ont leurs propres tests.
vi.mock('../auth/TwoFactorModal', () => ({ default: () => null }));
vi.mock('../legal/RgpdModal', () => ({ default: () => null }));

const owner = {
  id: 'usr_owner_1',
  email: 'owner@example.com',
  firstName: 'Jean',
  lastName: 'Dupont',
  role: 'OWNER',
  status: 'ACTIVE',
  twoFactorEnabled: true,
} as Partial<User>;

const renderLayout = (activeTab: 'dashboard' | 'login' = 'dashboard', onTabChange = vi.fn()) =>
  render(
    <MainLayout activeTab={activeTab} onTabChange={onTabChange}>
      <div>Hello Workspace Content</div>
    </MainLayout>,
  );

describe('MainLayout', () => {
  beforeEach(() => {
    currentUser = owner;
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders the page title, the owner menu and the content', async () => {
    renderLayout();

    expect(screen.getByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeDefined();
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    for (const label of [
      'Biens',
      'Locataires et baux',
      'Loyers',
      'Candidatures',
      'Charte graphique',
    ]) {
      expect(within(nav).getByRole('button', { name: new RegExp(`^${label}`) })).toBeDefined();
    }
    expect(screen.getByText('Hello Workspace Content')).toBeDefined();
    expect(screen.getByText('© 2026 PatrimoineOS')).toBeDefined();
    // Pastille de messages non lus, formulée pour les lecteurs d'écran.
    expect(
      await screen.findByRole('button', { name: /Messagerie, 2 conversations non lues/ }),
    ).toBeDefined();
  });

  it('marks the current page and navigates from the menu', () => {
    const onTabChange = vi.fn();
    renderLayout('dashboard', onTabChange);

    expect(
      screen.getByRole('button', { name: /^Tableau de bord$/ }).getAttribute('aria-current'),
    ).toBe('page');
    fireEvent.click(screen.getByRole('button', { name: /^Loyers/ }));
    expect(onTabChange).toHaveBeenCalledWith('rents');
  });

  it('shows tenants only their own pages', () => {
    currentUser = { ...owner, role: 'TENANT' } as Partial<User>;
    renderLayout();

    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(within(nav).getByRole('button', { name: /^Mon dossier candidat/ })).toBeDefined();
    expect(within(nav).queryByRole('button', { name: /^Locataires et baux/ })).toBeNull();
    expect(within(nav).queryByRole('button', { name: /^Biens/ })).toBeNull();
  });

  it('offers sign-in and sign-up when nobody is logged in', () => {
    currentUser = null;
    renderLayout('login');

    expect(screen.getByRole('button', { name: /^Connexion/ })).toBeDefined();
    expect(screen.getByRole('button', { name: /^Créer un compte/ })).toBeDefined();
    expect(screen.queryByRole('button', { name: /menu du compte/ })).toBeNull();
  });

  it('opens the account menu with security, data and sign-out, and closes it on Escape', () => {
    renderLayout();

    const chip = screen.getByRole('button', { name: /Jean Dupont.*menu du compte/ });
    expect(chip.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(chip);
    expect(chip.getAttribute('aria-expanded')).toBe('true');

    const menu = screen.getByRole('group', { name: 'Compte' });
    expect(
      within(menu).getByRole('button', { name: /Double authentification.*Activée/ }),
    ).toBeDefined();
    expect(within(menu).getByRole('button', { name: /Mes données personnelles/ })).toBeDefined();
    expect(within(menu).getByRole('button', { name: /Se déconnecter/ })).toBeDefined();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: 'Compte' })).toBeNull();
    expect(document.activeElement).toBe(chip);
  });

  it('toggles the mobile drawer with an announced state', () => {
    renderLayout();

    const toggle = screen.getByRole('button', { name: 'Ouvrir le menu' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Fermer le menu' })).toBeDefined();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('switches the theme from the header', () => {
    renderLayout();
    fireEvent.click(screen.getByRole('button', { name: 'Passer au thème sombre' }));
    expect(toggleTheme).toHaveBeenCalled();
  });
});
