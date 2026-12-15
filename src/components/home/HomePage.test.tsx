// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import HomePage from './HomePage';

vi.mock('../../store/themeStore', () => ({
  useThemeStore: () => ({ theme: 'light', toggleTheme: vi.fn() }),
}));
vi.mock('../legal/CookieBanner', () => ({ openCookieSettings: vi.fn() }));

const setup = () => {
  const handlers = { onLogin: vi.fn(), onRegister: vi.fn(), onOpenLegal: vi.fn() };
  render(<HomePage {...handlers} />);
  return handlers;
};

describe('HomePage', () => {
  afterEach(() => {
    cleanup();
  });

  it('presents the product with one main heading and indexable metadata', () => {
    setup();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/au même endroit/);
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    for (const title of ['Comment ça marche', 'Fonctionnalités', 'Tarifs', 'FAQ']) {
      expect(within(nav).getByRole('link', { name: title })).toBeDefined();
    }
    expect(screen.getByRole('heading', { name: 'Questions fréquentes' })).toBeDefined();
    expect(document.title).toMatch(/^PatrimoineOS — Gestion locative/);
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'index, follow',
    );
  });

  it('scrolls to the section of a direct link', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.history.replaceState(null, '', '/#tarifs');
    try {
      setup();
      expect(scrollIntoView.mock.contexts).toEqual([document.getElementById('tarifs')]);
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });

  it('sends owners and tenants to sign-up with the right account type', () => {
    const { onRegister, onLogin } = setup();

    fireEvent.click(screen.getAllByRole('button', { name: /Créer mon espace propriétaire/ })[0]);
    expect(onRegister).toHaveBeenLastCalledWith('owner');
    fireEvent.click(screen.getByRole('button', { name: 'Je suis locataire' }));
    expect(onRegister).toHaveBeenLastCalledWith('tenant');
    fireEvent.click(screen.getAllByRole('button', { name: 'Se connecter' })[0]);
    expect(onLogin).toHaveBeenCalled();
  });

  it('opens the legal pages from the footer', () => {
    const { onOpenLegal } = setup();
    const legal = screen.getByRole('navigation', { name: 'Légal' });

    fireEvent.click(within(legal).getByRole('button', { name: 'Confidentialité' }));
    expect(onOpenLegal).toHaveBeenCalledWith('privacy');
  });

  it('describes the decorative product preview for screen readers', () => {
    setup();
    const figure = screen.getByRole('figure');
    expect(figure.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(within(figure).getByText(/Aperçu du tableau de bord/)).toBeDefined();
  });

  it('toggles the compact menu with an announced state', () => {
    setup();
    const toggle = screen.getByRole('button', { name: 'Menu' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
