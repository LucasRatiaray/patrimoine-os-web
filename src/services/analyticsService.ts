import { getStoredCookieConsent } from '../components/legal/CookieBanner';

/**
 * Mesure d'audience avec Umami (auto-hébergé, sans cookie). Le script n'est
 * chargé qu'après consentement à la catégorie « Mesure d'audience » du
 * bandeau cookies ; un retrait du consentement coupe aussitôt les envois.
 * Désactivé sans VITE_UMAMI_SRC / VITE_UMAMI_WEBSITE_ID.
 *
 * Le suivi automatique d'Umami est coupé (data-auto-track="false") : les
 * pages vues sont envoyées par l'application, qui change d'écran sans
 * changer d'URL.
 */

type UmamiPayload = Record<string, unknown>;

interface Umami {
  track: {
    (): void;
    (event: string, data?: Record<string, string | number | boolean>): void;
    (payload: (props: UmamiPayload) => UmamiPayload): void;
  };
}

declare global {
  interface Window {
    umami?: Umami;
  }
}

export const CONSENT_CHANGED_EVENT = 'cookie-consent-changed';

type PendingCall = (umami: Umami) => void;

class AnalyticsService {
  private scriptLoaded = false;
  /** Appels faits avant la fin du chargement du script, envoyés ensuite. */
  private pending: PendingCall[] = [];

  private readonly scriptSrc: string | undefined;
  private readonly websiteId: string | undefined;

  constructor(
    scriptSrc = import.meta.env.VITE_UMAMI_SRC as string | undefined,
    websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined,
  ) {
    this.scriptSrc = scriptSrc;
    this.websiteId = websiteId;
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
    this.send((umami) => umami.track((props) => ({ ...props, url: path })));
  }

  /** Événement métier (ex. inscription, bien créé), sans donnée personnelle. */
  public trackEvent(name: string, props?: Record<string, string | number | boolean>): void {
    this.send((umami) => umami.track(name, props));
  }

  private send(call: PendingCall): void {
    if (!this.scriptLoaded || !this.hasConsent()) return;
    if (window.umami) call(window.umami);
    else this.pending.push(call);
  }

  private flush(): void {
    const calls = this.pending;
    this.pending = [];
    if (!window.umami || !this.hasConsent()) return;
    calls.forEach((call) => call(window.umami!));
  }

  private loadIfAllowed(): void {
    if (this.scriptLoaded || !this.scriptSrc || !this.websiteId || !this.hasConsent()) return;
    this.scriptLoaded = true;

    const script = document.createElement('script');
    script.defer = true;
    script.src = this.scriptSrc;
    script.dataset.websiteId = this.websiteId;
    script.dataset.autoTrack = 'false';
    script.dataset.doNotTrack = 'true';
    script.addEventListener('load', () => this.flush());
    document.head.appendChild(script);
    this.trackPageView(window.location.pathname);
  }
}

export const analytics = new AnalyticsService();
export { AnalyticsService };
