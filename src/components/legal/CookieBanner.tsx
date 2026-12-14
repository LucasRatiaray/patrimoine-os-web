import { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';

export interface CookieConsent {
  necessary: boolean;
  analytics: boolean;
  preferences: boolean;
  timestamp: string;
}

const STORAGE_KEY = 'patrimoine_cookie_consent';

export const getStoredCookieConsent = (): CookieConsent | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const openCookieSettings = () => {
  window.dispatchEvent(new CustomEvent('open-cookie-settings'));
};

export default function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [preferences, setPreferences] = useState(true);

  useEffect(() => {
    const existing = getStoredCookieConsent();
    if (!existing) {
      setIsVisible(true);
    }

    const handleOpenSettings = () => {
      const current = getStoredCookieConsent();
      if (current) {
        setAnalytics(current.analytics);
        setPreferences(current.preferences);
      }
      setIsCustomizing(true);
      setIsVisible(true);
    };

    window.addEventListener('open-cookie-settings', handleOpenSettings);
    return () => {
      window.removeEventListener('open-cookie-settings', handleOpenSettings);
    };
  }, []);

  const saveConsent = (analyticsVal: boolean, preferencesVal: boolean) => {
    const consent: CookieConsent = {
      necessary: true,
      analytics: analyticsVal,
      preferences: preferencesVal,
      timestamp: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // Ignore storage errors in test or private mode
    }
    // Prévient la mesure d'audience (chargée seulement après consentement).
    window.dispatchEvent(new CustomEvent('cookie-consent-changed'));
    setIsVisible(false);
    setIsCustomizing(false);
  };

  const handleAcceptAll = () => saveConsent(true, true);
  const handleRejectAll = () => saveConsent(false, false);
  const handleSaveCustom = () => saveConsent(analytics, preferences);

  if (!isVisible) return null;

  return (
    <aside
      aria-label="Gestion des cookies"
      role="region"
      style={{
        position: 'fixed',
        bottom: '24px',
        left: '20px',
        right: '20px',
        maxWidth: '720px',
        margin: '0 auto',
        zIndex: 9999,
        backgroundColor: 'var(--color-bg-card, #ffffff)',
        border: '1px solid var(--color-border, #e2e8f0)',
        borderRadius: 'var(--radius-xl, 16px)',
        padding: 'var(--spacing-lg, 20px)',
        boxShadow:
          'var(--shadow-xl, 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1))',
        backdropFilter: 'blur(10px)',
        animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <span style={{ fontSize: '24px', lineHeight: 1 }} aria-hidden="true">
          <Icon name="cookie" size={22} />
        </span>
        <div style={{ flex: 1 }}>
          <h2
            style={{
              fontSize: 'var(--font-size-md, 16px)',
              fontWeight: 700,
              color: 'var(--color-text-primary, #0f172a)',
              marginBottom: '6px',
            }}
          >
            Respect de votre vie privée & Cookies (CNIL / RGPD)
          </h2>
          <p
            style={{
              fontSize: 'var(--font-size-sm, 14px)',
              color: 'var(--color-text-secondary, #475569)',
              lineHeight: 1.5,
              margin: 0,
            }}
          >
            PatrimoineOS utilise des cookies techniques indispensables au fonctionnement du service
            (authentification sécurisée, protection CSRF/2FA). Avec votre consentement, nous
            utilisons également des cookies de mesure d'audience anonyme et de personnalisation de
            l'affichage.
          </p>
        </div>
      </div>

      {isCustomizing && (
        <div
          style={{
            marginTop: 'var(--spacing-md, 16px)',
            paddingTop: 'var(--spacing-md, 16px)',
            borderTop: '1px solid var(--color-border, #e2e8f0)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Nécessaires */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 14px',
              backgroundColor: 'var(--color-bg-page, #f8fafc)',
              borderRadius: 'var(--radius-md, 8px)',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm, 14px)' }}>
                Cookies techniques essentiels
              </div>
              <div
                style={{
                  fontSize: 'var(--font-size-xs, 12px)',
                  color: 'var(--color-text-muted, #64748b)',
                }}
              >
                Nécessaires à la sécurité, à la session de connexion et au 2FA. Toujours actifs.
              </div>
            </div>
            <span
              style={{
                fontSize: 'var(--font-size-xs, 12px)',
                fontWeight: 600,
                color: 'var(--color-brand, #3b82f6)',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                padding: '4px 10px',
                borderRadius: 'var(--radius-full, 9999px)',
              }}
            >
              Obligatoire
            </span>
          </div>

          {/* Préférences */}
          <label
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 14px',
              backgroundColor: 'var(--color-bg-page, #f8fafc)',
              borderRadius: 'var(--radius-md, 8px)',
              cursor: 'pointer',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm, 14px)' }}>
                Cookies de préférences & thème
              </div>
              <div
                style={{
                  fontSize: 'var(--font-size-xs, 12px)',
                  color: 'var(--color-text-muted, #64748b)',
                }}
              >
                Mémorisation du mode sombre/clair et filtres d'affichage.
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
              aria-label="Autoriser les cookies de préférences"
              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
            />
          </label>

          {/* Mesure d'audience */}
          <label
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 14px',
              backgroundColor: 'var(--color-bg-page, #f8fafc)',
              borderRadius: 'var(--radius-md, 8px)',
              cursor: 'pointer',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm, 14px)' }}>
                Mesure d'audience & statistiques
              </div>
              <div
                style={{
                  fontSize: 'var(--font-size-xs, 12px)',
                  color: 'var(--color-text-muted, #64748b)',
                }}
              >
                Données de navigation anonymisées pour améliorer les performances de l'application.
              </div>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              aria-label="Autoriser les cookies d'analyse"
              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
            />
          </label>
        </div>
      )}

      <div
        style={{
          marginTop: 'var(--spacing-md, 16px)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--spacing-sm, 8px)',
          justifyContent: 'flex-end',
          alignItems: 'center',
        }}
      >
        {isCustomizing ? (
          <>
            <Button variant="outline" size="sm" onClick={() => setIsCustomizing(false)}>
              Annuler
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveCustom}>
              Enregistrer mes choix
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={() => setIsCustomizing(true)}>
              Personnaliser
            </Button>
            <Button variant="outline" size="sm" onClick={handleRejectAll}>
              Tout refuser
            </Button>
            <Button variant="primary" size="sm" onClick={handleAcceptAll}>
              Tout accepter
            </Button>
          </>
        )}
      </div>
    </aside>
  );
}
