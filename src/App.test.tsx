// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, within, fireEvent, cleanup } from '@testing-library/react';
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
    window.scrollTo = vi.fn();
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
    expect(screen.getByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeDefined();
    // Check that we don't show Register or Design System pages
    expect(screen.queryByRole('heading', { level: 1, name: 'Charte graphique' })).toBeNull();
    expect(screen.queryByRole('heading', { level: 1, name: 'Créer votre compte' })).toBeNull();
  });

  it('shows the public home page on "/" without a session', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/au même endroit/);
    expect(window.location.pathname).toBe('/');
    expect(screen.queryByRole('navigation', { name: 'Navigation principale' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: /^Tableau de bord$/ })).toBeNull();
  });

  it('keeps the home page in place when a section link changes the hash', () => {
    render(<App />);
    const heading = screen.getByRole('heading', { level: 1 });

    // Le navigateur déclenche popstate au clic sur une ancre, sans changer de page.
    window.history.pushState(null, '', '/#tarifs');
    fireEvent.popState(window);

    // Même élément : l'accueil n'a pas été remonté, la position de lecture est gardée.
    expect(screen.getByRole('heading', { level: 1 })).toBe(heading);
  });

  it('opens a page at the top, wherever the link was', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'CGU' }));

    expect(window.location.pathname).toBe('/cgu');
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'instant' });
  });

  it('opens the legal notice from its own address', () => {
    window.history.replaceState(null, '', '/mentions-legales');
    render(<App />);

    expect(screen.getByRole('heading', { level: 2, name: 'Mentions légales' })).toBeDefined();
    expect(document.title).toContain('Mentions légales');
  });

  it('changes the legal page from the footer of another legal page', () => {
    window.history.replaceState(null, '', '/cgu');
    render(<App />);

    const footer = within(screen.getByRole('navigation', { name: 'Informations légales' }));
    fireEvent.click(footer.getByRole('button', { name: 'Mentions légales' }));

    expect(window.location.pathname).toBe('/mentions-legales');
    expect(
      screen.getByRole('tab', { name: 'Mentions légales' }).getAttribute('aria-selected'),
    ).toBe('true');

    // Dans l'autre sens, un onglet change l'adresse : la page se recharge et se partage.
    fireEvent.click(screen.getByRole('tab', { name: /Conditions de vente/ }));
    expect(window.location.pathname).toBe('/cgv');
  });

  it('shows the cookie banner on the home page for a first visit', () => {
    localStorage.removeItem('patrimoine_cookie_consent');
    render(<App />);

    expect(screen.getByRole('region', { name: 'Gestion des cookies' })).toBeDefined();
  });

  it('reopens the cookie settings from the home page footer', () => {
    localStorage.setItem(
      'patrimoine_cookie_consent',
      JSON.stringify({
        necessary: true,
        analytics: false,
        preferences: true,
        timestamp: new Date().toISOString(),
      }),
    );
    render(<App />);
    expect(screen.queryByRole('region', { name: 'Gestion des cookies' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Gestion des cookies' }));
    expect(screen.getByRole('region', { name: 'Gestion des cookies' })).toBeDefined();
  });

  it('opens sign-up with the owner type preselected from the home page', () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /Créer mon espace propriétaire/ })[0]);
    expect(window.location.pathname + window.location.search).toBe('/register?role=owner');
    expect(screen.getByRole('heading', { level: 1, name: 'Créer votre compte' })).toBeDefined();
    expect(screen.getByRole('radio', { name: /Propriétaire/ }).getAttribute('aria-checked')).toBe(
      'true',
    );
  });

  it('renders RegisterPage on initial navigation to "/register"', () => {
    window.history.pushState(null, '', '/register');
    render(<App />);

    // Inscription header should be present
    expect(screen.getByRole('heading', { level: 1, name: 'Créer votre compte' })).toBeDefined();
    // Dashboard page elements should not be present
    expect(screen.queryByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeNull();
  });

  it('renders DesignSystemShowcase on initial navigation to "/design-system"', () => {
    window.history.pushState(null, '', '/design-system');
    render(<App />);

    // Design System header should be present
    expect(screen.getByRole('heading', { level: 1, name: 'Charte graphique' })).toBeDefined();
    expect(screen.queryByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeNull();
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
    expect(screen.getByRole('heading', { level: 1, name: 'Charte graphique' })).toBeDefined();

    // Retour au tableau de bord par le menu
    const dashboardLink = screen.getByRole('button', { name: /^Tableau de bord$/ });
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
    expect(screen.getByRole('heading', { level: 1, name: 'Créer votre compte' })).toBeDefined();

    // Navigate to /design-system
    window.history.pushState(null, '', '/design-system');
    fireEvent(window, new PopStateEvent('popstate'));

    // App state should update to render Design System
    expect(screen.getByRole('heading', { level: 1, name: 'Charte graphique' })).toBeDefined();
  });
});
