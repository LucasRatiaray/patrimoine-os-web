// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('thème du site', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
    // Ordinateur réglé en sombre.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('dark'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
  });

  it('est clair par défaut, même sur un ordinateur en sombre', async () => {
    const { useThemeStore } = await import('./themeStore');
    expect(useThemeStore.getState().theme).toBe('light');
  });

  it('garde le choix sombre fait avec le bouton du site', async () => {
    localStorage.setItem('theme-storage', JSON.stringify({ state: { theme: 'dark' }, version: 1 }));
    const { useThemeStore } = await import('./themeStore');
    expect(useThemeStore.getState().theme).toBe('dark');
  });

  it('remet en clair un thème enregistré par l’ancienne version (qui suivait le système)', async () => {
    localStorage.setItem('theme-storage', JSON.stringify({ state: { theme: 'dark' }, version: 0 }));
    const { useThemeStore } = await import('./themeStore');
    expect(useThemeStore.getState().theme).toBe('light');
  });
});
