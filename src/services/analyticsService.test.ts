// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AnalyticsService } from './analyticsService';

const CONSENT_KEY = 'patrimoine_cookie_consent';
const giveConsent = (analytics: boolean) =>
  localStorage.setItem(
    CONSENT_KEY,
    JSON.stringify({ necessary: true, analytics, preferences: false, timestamp: '' }),
  );
const plausibleScripts = () => document.head.querySelectorAll('script[data-domain]');

const SRC = 'https://stats.example/js/script.manual.js';
let stops: Array<() => void> = [];
const start = (service: AnalyticsService) => stops.push(service.init());

describe('AnalyticsService', () => {
  afterEach(() => {
    stops.forEach((stop) => stop());
    stops = [];
  });

  beforeEach(() => {
    localStorage.clear();
    delete window.plausible;
    plausibleScripts().forEach((script) => script.remove());
  });

  it('loads nothing and sends nothing without consent', () => {
    const service = new AnalyticsService(SRC, 'example.org');
    start(service);
    service.trackPageView('/dashboard');

    expect(service.hasConsent()).toBe(false);
    expect(plausibleScripts()).toHaveLength(0);
    expect(window.plausible).toBeUndefined();
  });

  it('loads the script once consent is given in the cookie banner', () => {
    const service = new AnalyticsService(SRC, 'example.org');
    start(service);

    giveConsent(true);
    window.dispatchEvent(new CustomEvent('cookie-consent-changed'));

    const scripts = plausibleScripts();
    expect(scripts).toHaveLength(1);
    expect((scripts[0] as HTMLScriptElement).dataset.domain).toBe('example.org');
    // La première page vue est mise en file d'attente jusqu'au chargement.
    expect(window.plausible?.q).toHaveLength(1);
  });

  it('stops sending as soon as consent is withdrawn', () => {
    giveConsent(true);
    const service = new AnalyticsService(SRC, 'example.org');
    start(service);
    const plausible = vi.fn();
    window.plausible = plausible;

    service.trackEvent('signup', { role: 'owner' });
    giveConsent(false);
    service.trackPageView('/properties');

    expect(plausible).toHaveBeenCalledTimes(1);
    expect(plausible).toHaveBeenCalledWith('signup', { props: { role: 'owner' } });
  });

  it('stays disabled when Plausible is not configured', () => {
    giveConsent(true);
    const service = new AnalyticsService(undefined, undefined);
    start(service);

    expect(plausibleScripts()).toHaveLength(0);
  });
});
