import * as Sentry from '@sentry/react';

/**
 * Signalement des erreurs du site vers Sentry ou GlitchTip (même protocole).
 * Désactivé sans VITE_SENTRY_DSN (développement, tests). Aucun cookie et
 * aucune donnée personnelle : pas d'adresse IP, pas de contenu de formulaire.
 */
export function initMonitoring(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: (import.meta.env.VITE_SENTRY_ENVIRONMENT as string | undefined) ?? 'production',
    release: import.meta.env.VITE_APP_RELEASE as string | undefined,
    tracesSampleRate: 0,
    beforeSend(event) {
      // Les liens de connexion ou de réinitialisation portent un jeton.
      if (event.request?.url) event.request.url = event.request.url.split(/[?#]/)[0];
      delete event.user;
      return event;
    },
  });
}

/** Transmet une erreur capturée par un composant (sans effet si désactivé). */
export function reportError(error: unknown, componentStack?: string | null): void {
  Sentry.captureException(error, {
    contexts: componentStack ? { react: { componentStack } } : undefined,
  });
}
