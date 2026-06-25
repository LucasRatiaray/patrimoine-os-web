// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from './App';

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
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders Dashboard by default on root path "/"', () => {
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
    render(<App />);

    // Click on "Création de compte" sidebar tab
    // We target the sidebar menu button for Register page
    const registerLink = screen.getByRole('button', { name: /Création de compte/i });
    fireEvent.click(registerLink);

    // URL should be updated to /register
    expect(window.location.pathname).toBe('/register');
    expect(screen.getByRole('heading', { level: 1, name: 'Inscription' })).toBeDefined();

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
