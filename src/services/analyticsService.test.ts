// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { analytics } from './analyticsService';

describe('AnalyticsService', () => {
  beforeEach(() => {
    localStorage.clear();
    analytics.clear();
    delete window.plausible;
    delete window._paq;
  });

  it('does not record events when user has not consented', () => {
    analytics.trackPageView('/dashboard');
    analytics.trackEvent('Auth', 'login');

    expect(analytics.hasConsent()).toBe(false);
    expect(analytics.getRecentEvents()).toHaveLength(0);
  });

  it('records page views and events when user has granted analytics consent', () => {
    localStorage.setItem(
      'cookie_consent',
      JSON.stringify({ necessary: true, analytics: true, functional: false }),
    );

    expect(analytics.hasConsent()).toBe(true);

    analytics.trackPageView('/properties', 'Liste des biens');
    analytics.trackEvent('Properties', 'filter_change', 'Libre');

    const events = analytics.getRecentEvents();
    expect(events).toHaveLength(2);
    expect(events[0].category).toBe('Properties');
    expect(events[0].action).toBe('filter_change');
    expect(events[1].category).toBe('Navigation');
    expect(events[1].action).toBe('page_view');
  });

  it('dispatches to window.plausible and window._paq when available', () => {
    localStorage.setItem(
      'cookie_consent',
      JSON.stringify({ necessary: true, analytics: true }),
    );

    const plausibleMock = vi.fn();
    window.plausible = plausibleMock;

    const paqMock: unknown[] = [];
    window._paq = paqMock;

    analytics.trackPageView('/advisor');
    analytics.trackEvent('Advisor', 'ask_question', 'rentability', 10);

    expect(plausibleMock).toHaveBeenCalledTimes(2);
    expect(paqMock.length).toBeGreaterThan(0);
  });

  it('clears event buffer properly', () => {
    localStorage.setItem(
      'cookie_consent',
      JSON.stringify({ analytics: true }),
    );

    analytics.trackEvent('Test', 'test_action');
    expect(analytics.getRecentEvents()).toHaveLength(1);

    analytics.clear();
    expect(analytics.getRecentEvents()).toHaveLength(0);
  });
});
