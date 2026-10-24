// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react';
import CookieBanner, {
  getStoredCookieConsent,
  openCookieSettings,
} from './CookieBanner';

describe('CookieBanner Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders banner when no consent is stored', () => {
    render(<CookieBanner />);

    expect(screen.getByText(/Respect de votre vie privée & Cookies/i)).toBeDefined();
    expect(screen.getByRole('button', { name: /Tout accepter/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Tout refuser/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Personnaliser/i })).toBeDefined();
  });

  it('does not render banner if consent is already stored in localStorage', () => {
    localStorage.setItem(
      'patrimoine_cookie_consent',
      JSON.stringify({
        necessary: true,
        analytics: true,
        preferences: true,
        timestamp: new Date().toISOString(),
      }),
    );

    render(<CookieBanner />);

    expect(
      screen.queryByText(/Respect de votre vie privée & Cookies/i),
    ).toBeNull();
  });

  it('stores all cookies as true when Tout accepter is clicked and hides banner', () => {
    render(<CookieBanner />);

    const acceptBtn = screen.getByRole('button', { name: /Tout accepter/i });
    fireEvent.click(acceptBtn);

    const stored = getStoredCookieConsent();
    expect(stored).not.toBeNull();
    expect(stored?.necessary).toBe(true);
    expect(stored?.analytics).toBe(true);
    expect(stored?.preferences).toBe(true);

    expect(
      screen.queryByText(/Respect de votre vie privée & Cookies/i),
    ).toBeNull();
  });

  it('stores analytics as false when Tout refuser is clicked', () => {
    render(<CookieBanner />);

    const rejectBtn = screen.getByRole('button', { name: /Tout refuser/i });
    fireEvent.click(rejectBtn);

    const stored = getStoredCookieConsent();
    expect(stored?.necessary).toBe(true);
    expect(stored?.analytics).toBe(false);
    expect(stored?.preferences).toBe(false);
  });

  it('opens customize view when Personnaliser is clicked', () => {
    render(<CookieBanner />);

    const customizeBtn = screen.getByRole('button', { name: /Personnaliser/i });
    fireEvent.click(customizeBtn);

    expect(screen.getByText(/Cookies techniques essentiels/i)).toBeDefined();
    expect(screen.getByText(/Cookies de préférences & thème/i)).toBeDefined();
    expect(screen.getByText(/Mesure d'audience & statistiques/i)).toBeDefined();

    const saveBtn = screen.getByRole('button', { name: /Enregistrer mes choix/i });
    fireEvent.click(saveBtn);

    const stored = getStoredCookieConsent();
    expect(stored).not.toBeNull();
  });

  it('re-opens banner when openCookieSettings() event is triggered', async () => {
    localStorage.setItem(
      'patrimoine_cookie_consent',
      JSON.stringify({
        necessary: true,
        analytics: false,
        preferences: true,
        timestamp: new Date().toISOString(),
      }),
    );

    render(<CookieBanner />);
    expect(
      screen.queryByText(/Respect de votre vie privée & Cookies/i),
    ).toBeNull();

    act(() => {
      openCookieSettings();
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Respect de votre vie privée & Cookies/i),
      ).toBeDefined();
    });
    expect(screen.getByRole('button', { name: /Enregistrer mes choix/i })).toBeDefined();
  });
});
