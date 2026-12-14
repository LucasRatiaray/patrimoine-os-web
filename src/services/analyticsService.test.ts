// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AnalyticsService } from './analyticsService';

const CONSENT_KEY = 'patrimoine_cookie_consent';
const giveConsent = (analytics: boolean) =>
  localStorage.setItem(
    CONSENT_KEY,
    JSON.stringify({ necessary: true, analytics, preferences: false, timestamp: '' }),
  );
const umamiScripts = () =>
  document.head.querySelectorAll<HTMLScriptElement>('script[data-website-id]');

const SRC = 'https://stats.example/script.js';
const WEBSITE_ID = '00000000-0000-0000-0000-000000000000';
let stops: Array<() => void> = [];
const start = (service: AnalyticsService) => stops.push(service.init());

/** Simule le script Umami chargé : enregistre les appels à track(). */
const fakeUmami = () => {
  const track = vi.fn();
  window.umami = { track } as unknown as NonNullable<typeof window.umami>;
  return track;
};

describe('AnalyticsService', () => {
  afterEach(() => {
    stops.forEach((stop) => stop());
    stops = [];
  });

  beforeEach(() => {
    localStorage.clear();
    delete window.umami;
    umamiScripts().forEach((script) => script.remove());
  });

  it('loads nothing and sends nothing without consent', () => {
    const service = new AnalyticsService(SRC, WEBSITE_ID);
    start(service);
    const track = fakeUmami();
    service.trackPageView('/dashboard');

    expect(service.hasConsent()).toBe(false);
    expect(umamiScripts()).toHaveLength(0);
    expect(track).not.toHaveBeenCalled();
  });

  it('loads the script once consent is given, then sends the first page view', () => {
    const service = new AnalyticsService(SRC, WEBSITE_ID);
    start(service);

    giveConsent(true);
    window.dispatchEvent(new CustomEvent('cookie-consent-changed'));

    const scripts = umamiScripts();
    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toBe(SRC);
    expect(scripts[0].dataset.websiteId).toBe(WEBSITE_ID);
    expect(scripts[0].dataset.autoTrack).toBe('false');

    // La première page vue attend la fin du chargement du script.
    const track = fakeUmami();
    expect(track).not.toHaveBeenCalled();
    scripts[0].dispatchEvent(new Event('load'));

    expect(track).toHaveBeenCalledTimes(1);
    const payload = track.mock.calls[0][0] as (props: Record<string, unknown>) => unknown;
    expect(payload({ website: WEBSITE_ID, url: '/' })).toEqual({ website: WEBSITE_ID, url: '/' });
  });

  it('sends page views with the screen path and events with their data', () => {
    giveConsent(true);
    const service = new AnalyticsService(SRC, WEBSITE_ID);
    start(service);
    const track = fakeUmami();

    service.trackPageView('/properties');
    service.trackEvent('signup', { role: 'owner' });

    const payload = track.mock.calls[0][0] as (props: Record<string, unknown>) => unknown;
    expect(payload({ website: WEBSITE_ID, url: '/' })).toEqual({
      website: WEBSITE_ID,
      url: '/properties',
    });
    expect(track).toHaveBeenLastCalledWith('signup', { role: 'owner' });
  });

  it('stops sending as soon as consent is withdrawn', () => {
    giveConsent(true);
    const service = new AnalyticsService(SRC, WEBSITE_ID);
    start(service);
    const track = fakeUmami();

    service.trackEvent('signup', { role: 'owner' });
    giveConsent(false);
    service.trackPageView('/properties');

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('signup', { role: 'owner' });
  });

  it('stays disabled when Umami is not configured', () => {
    giveConsent(true);
    const service = new AnalyticsService(undefined, undefined);
    start(service);

    expect(umamiScripts()).toHaveLength(0);
  });
});
