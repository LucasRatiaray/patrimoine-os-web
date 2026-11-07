// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from './App';
import { useAuthStore } from './store/authStore';

// Pas de connexion réelle à l'API ni au temps réel dans ces tests.
vi.mock('./services/chatSocket', () => ({
  ensureChatConnection: vi.fn(() => Promise.resolve()),
  onChatMessage: vi.fn(() => () => undefined),
}));

vi.mock('./services/chatService', () => ({
  UNREAD_CHANGED_EVENT: 'chat:unread-changed',
  fetchUnreadCount: vi.fn(() => Promise.resolve({ conversations: 0, messages: 0 })),
}));

// Mock themeStore so we don't depend on actual Zustand store persisted values
vi.mock('./store/themeStore', () => ({
  useThemeStore: () => ({
    theme: 'light',
    toggleTheme: vi.fn(),
  }),
}));

describe('App Routing', () => {
  beforeEach(() => {
    // Reset location pathname to root before each test
    window.history.pushState(null, '', '/');
    useAuthStore.getState().logout();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders Dashboard by default on root path "/"', () => {
    // Log in a mock user so dashboard is shown instead of redirecting to /login
    useAuthStore.setState({
      user: {
        id: 'usr_owner_1',
        email: 'owner@example.com',
        firstName: 'Jean',
        lastName: 'Dupont',
        role: 'OWNER',
        status: 'ACTIVE',
        isEmailVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(<App />);

    // Check that dashboard elements are present
    expect(screen.getByRole('heading', { level: 1, name: 'Tableau de Pilotage' })).toBeDefined();
    // Check that we don't show Register or Design System pages
    expect(
      screen.queryByRole('heading', { level: 1, name: 'Charte Graphique & Design Tokens' }),
    ).toBeNull();
    expect(screen.queryByRole('heading', { level: 1, name: 'Inscription' })).toBeNull();
  });

  it('renders RegisterPage on initial navigation to "/register"', () => {
    window.history.pushState(null, '', '/register');
    render(<App />);

    // Inscription header should be present
    expect(screen.getByRole('heading', { level: 1, name: 'Inscription' })).toBeDefined();
    // Dashboard page elements should not be present
    expect(screen.queryByRole('heading', { level: 1, name: 'Tableau de Pilotage' })).toBeNull();
  });

  it('renders DesignSystemShowcase on initial navigation to "/design-system"', () => {
    window.history.pushState(null, '', '/design-system');
    render(<App />);

    // Design System header should be present
    expect(
      screen.getByRole('heading', { level: 1, name: 'Charte Graphique & Design Tokens' }),
    ).toBeDefined();
    expect(screen.queryByRole('heading', { level: 1, name: 'Tableau de Pilotage' })).toBeNull();
  });

  it('updates the URL when clicking sidebar navigation links', () => {
    // Log in a mock user so dashboard links are rendered in MainLayout
    useAuthStore.setState({
      user: {
        id: 'usr_owner_1',
        email: 'owner@example.com',
        firstName: 'Jean',
        lastName: 'Dupont',
        role: 'OWNER',
        status: 'ACTIVE',
        isEmailVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(<App />);

    // Click on "Charte Graphique" sidebar tab
    const designSystemLink = screen.getByRole('button', { name: /Charte Graphique/i });
    fireEvent.click(designSystemLink);

    // URL should be updated to /design-system
    expect(window.location.pathname).toBe('/design-system');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Charte Graphique & Design Tokens' }),
    ).toBeDefined();

    // Click back on "Tableau de Pilotage"
    const dashboardLink = screen.getByRole('button', { name: /Tableau de Pilotage/i });
    fireEvent.click(dashboardLink);

    // URL should be updated back to /
    expect(window.location.pathname).toBe('/');
  });

  it('handles popstate browser back/forward buttons correctly', () => {
    render(<App />);

    // Simulate browser back/forward navigation to /register
    window.history.pushState(null, '', '/register');
    fireEvent(window, new PopStateEvent('popstate'));

    // App state should update to render RegisterPage
    expect(screen.getByRole('heading', { level: 1, name: 'Inscription' })).toBeDefined();

    // Navigate to /design-system
    window.history.pushState(null, '', '/design-system');
    fireEvent(window, new PopStateEvent('popstate'));

    // App state should update to render Design System
    expect(
      screen.getByRole('heading', { level: 1, name: 'Charte Graphique & Design Tokens' }),
    ).toBeDefined();
  });
});
