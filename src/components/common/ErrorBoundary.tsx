import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { Card, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Logging d'observabilité & transmission Sentry / Datadog
    console.error('[Observabilité - ErrorBoundary] Erreur capturée :', error, errorInfo);

    const sentry = (window as unknown as { Sentry?: { captureException: (err: unknown, ctx: unknown) => void } }).Sentry;
    if (sentry) {
      sentry.captureException(error, { extra: errorInfo });
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '60vh',
            padding: 'var(--spacing-xl)',
            fontFamily: 'var(--font-primary)',
          }}
        >
          <Card style={{ maxWidth: '480px', width: '100%', textAlign: 'center' }}>
            <div style={{ padding: 'var(--spacing-xl)' }}>
              <div
                style={{
                  fontSize: '48px',
                  marginBottom: 'var(--spacing-md)',
                  lineHeight: 1,
                }}
                aria-hidden="true"
              >
                ⚠️
              </div>
              <h2
                style={{
                  margin: '0 0 var(--spacing-sm) 0',
                  fontSize: 'var(--font-size-xl)',
                  color: 'var(--color-text-primary)',
                }}
              >
                Une anomalie inattendue est survenue
              </h2>
              <p
                style={{
                  margin: '0 0 var(--spacing-md) 0',
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--color-text-secondary)',
                  lineHeight: 1.5,
                }}
              >
                L'application a rencontré une erreur d'affichage. Notre système de monitoring et
                d'observabilité a été notifié de l'incident.
              </p>

              {this.state.error && (
                <div
                  style={{
                    backgroundColor: 'var(--color-danger-bg)',
                    border: '1px solid var(--color-danger)',
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--spacing-sm)',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-danger)',
                    textAlign: 'left',
                    fontFamily: 'monospace',
                    overflowX: 'auto',
                    marginBottom: 'var(--spacing-md)',
                  }}
                >
                  {this.state.error.message}
                </div>
              )}
            </div>

            <CardFooter
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--spacing-xs)',
                padding: '0 var(--spacing-xl) var(--spacing-xl)',
              }}
            >
              <Button
                variant="primary"
                style={{ width: '100%' }}
                onClick={this.handleReload}
              >
                Rafraîchir la page
              </Button>
              <Button
                variant="outline"
                style={{ width: '100%' }}
                onClick={this.handleGoHome}
              >
                Retour à l'accueil
              </Button>
            </CardFooter>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
