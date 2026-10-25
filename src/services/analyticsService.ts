/**
 * AnalyticsService — Observabilité & Télémétrie conforme RGPD (ePrivacy & CNIL)
 * Les événements ne sont envoyés que si l'utilisateur a consenti à la catégorie "analytics".
 */

export interface AnalyticsEvent {
  id: string;
  category: string;
  action: string;
  label?: string;
  value?: number;
  timestamp: string;
}

declare global {
  interface Window {
    plausible?: (eventName: string, options?: { props?: Record<string, unknown> }) => void;
    _paq?: Array<unknown>;
  }
}

class AnalyticsService {
  private eventsBuffer: AnalyticsEvent[] = [];
  private readonly maxBufferSize = 50;

  /**
   * Vérifie si l'utilisateur a consenti aux cookies analytiques dans le CookieBanner
   */
  public hasConsent(): boolean {
    try {
      const stored = localStorage.getItem('cookie_consent');
      if (!stored) return false;
      const parsed = JSON.parse(stored) as { analytics?: boolean };
      return Boolean(parsed.analytics);
    } catch {
      return false;
    }
  }

  /**
   * Enregistre une vue de page (Page View)
   */
  public trackPageView(path: string, title?: string): void {
    if (!this.hasConsent()) return;

    this.recordEvent('Navigation', 'page_view', path);

    // Intégration Plausible (si script chargé)
    if (typeof window.plausible === 'function') {
      window.plausible('pageview', { props: { path, title } });
    }

    // Intégration Matomo (si script chargé)
    if (Array.isArray(window._paq)) {
      window._paq.push(['setCustomUrl', path]);
      window._paq.push(['trackPageView', title]);
    }
  }

  /**
   * Enregistre un événement métier (ex: login, magic_link_sent, rent_paid)
   */
  public trackEvent(
    category: string,
    action: string,
    label?: string,
    value?: number,
  ): void {
    if (!this.hasConsent()) return;

    this.recordEvent(category, action, label, value);

    if (typeof window.plausible === 'function') {
      window.plausible(`${category}_${action}`, {
        props: { label, value },
      });
    }

    if (Array.isArray(window._paq)) {
      window._paq.push(['trackEvent', category, action, label, value]);
    }
  }

  /**
   * Stocke l'événement dans le tampon local pour affichage dans le dashboard admin
   */
  private recordEvent(
    category: string,
    action: string,
    label?: string,
    value?: number,
  ): void {
    const event: AnalyticsEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      category,
      action,
      label,
      value,
      timestamp: new Date().toISOString(),
    };

    this.eventsBuffer.unshift(event);
    if (this.eventsBuffer.length > this.maxBufferSize) {
      this.eventsBuffer.pop();
    }
  }

  /**
   * Récupère les événements récents pour le tableau de bord d'observabilité
   */
  public getRecentEvents(): AnalyticsEvent[] {
    return [...this.eventsBuffer];
  }

  /**
   * Vide le tampon (ex: réinitialisation ou retrait de consentement)
   */
  public clear(): void {
    this.eventsBuffer = [];
  }
}

export const analytics = new AnalyticsService();
