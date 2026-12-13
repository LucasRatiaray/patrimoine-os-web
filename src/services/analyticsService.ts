import { getStoredCookieConsent } from '../components/legal/CookieBanner';

/**
 * Mesure d'audience avec Plausible (auto-hébergé, sans cookie). Le script
 * n'est chargé qu'après consentement à la catégorie « Mesure d'audience » du
 * bandeau cookies ; un retrait du consentement coupe aussitôt les envois.
 * Désactivé sans VITE_PLAUSIBLE_SRC / VITE_PLAUSIBLE_DOMAIN.
 */

type PlausibleFn = ((event: string, options?: Record<string, unknown>) => void) & {
  q?: unknown[];
};

declare global {
  interface Window {
    plausible?: PlausibleFn;
  }
}

export const CONSENT_CHANGED_EVENT = 'cookie-consent-changed';

class AnalyticsService {
  private scriptLoaded = false;

  private readonly scriptSrc: string | undefined;
  private readonly domain: string | undefined;

  constructor(
    scriptSrc = import.meta.env.VITE_PLAUSIBLE_SRC as string | undefined,
    domain = import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined,
  ) {
    this.scriptSrc = scriptSrc;
    this.domain = domain;
  }

  public hasConsent(): boolean {
    return getStoredCookieConsent()?.analytics === true;
  }

  /**
   * À appeler au démarrage : charge le script si le consentement est déjà
   * donné, sinon dès qu'il l'est. Renvoie de quoi arrêter l'écoute.
   */
  public init(): () => void {
    const onConsentChanged = () => this.loadIfAllowed();
    this.loadIfAllowed();
    window.addEventListener(CONSENT_CHANGED_EVENT, onConsentChanged);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, onConsentChanged);
  }

  public trackPageView(path: string): void {
    this.send('pageview', { u: `${window.location.origin}${path}` });
  }

  /** Événement métier (ex. inscription, bien créé), sans donnée personnelle. */
  public trackEvent(name: string, props?: Record<string, string | number | boolean>): void {
    this.send(name, props ? { props } : undefined);
  }

  private send(event: string, options?: Record<string, unknown>): void {
    if (!this.hasConsent() || typeof window.plausible !== 'function') return;
    window.plausible(event, options);
  }

  private loadIfAllowed(): void {
    if (this.scriptLoaded || !this.scriptSrc || !this.domain || !this.hasConsent()) return;
    this.scriptLoaded = true;

    // File d'attente officielle : les appels faits avant le chargement du
    // script sont envoyés dès qu'il est prêt.
    window.plausible =
      window.plausible ??
      Object.assign(
        (...args: unknown[]) => {
          (window.plausible!.q = window.plausible!.q ?? []).push(args);
        },
        { q: [] as unknown[] },
      );

    const script = document.createElement('script');
    script.defer = true;
    script.src = this.scriptSrc;
    script.dataset.domain = this.domain;
    document.head.appendChild(script);
    this.trackPageView(window.location.pathname);
  }
}

export const analytics = new AnalyticsService();
export { AnalyticsService };
