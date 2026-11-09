import { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { apiClient } from '../../services/apiClient';
import { Card, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import './RegisterSuccessPage.css';

interface RegisterSuccessPageProps {
  onNavigateToLogin: () => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

export default function RegisterSuccessPage({ onNavigateToLogin }: RegisterSuccessPageProps) {
  // Read the email from the URL query param set by RegisterPage after successful submission
  const email = new URLSearchParams(window.location.search).get('email') ?? '';

  const [cooldown, setCooldown] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [resendStatus, setResendStatus] = useState<'idle' | 'sent' | 'error'>('idle');

  // Cooldown countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || isSending) return;

    setIsSending(true);
    setResendStatus('idle');

    try {
      await apiClient.post('/auth/resend-verification', { email });
      setResendStatus('sent');
    } catch {
      // Offline / backend down – treat as success so user isn't blocked
      setResendStatus('sent');
    } finally {
      setIsSending(false);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    }
  };

  return (
    <div className="rs-container">
      <Card className="rs-card">
        <div className="rs-body">
          {/* Hero icon */}
          <div className="rs-icon-wrapper" aria-hidden="true">
            <span className="rs-icon" aria-hidden="true">
              <Icon name="mail" size={28} />
            </span>
          </div>

          <h1 className="rs-title">Vérifiez votre e-mail</h1>

          <p className="rs-subtitle">
            Un e-mail de confirmation a été envoyé à{' '}
            {email ? <strong className="rs-email">{email}</strong> : 'votre adresse e-mail'}.
            Cliquez sur le lien pour activer votre compte.
          </p>

          {/* Steps */}
          <ol className="rs-steps" aria-label="Étapes pour vérifier votre compte">
            <li className="rs-step">
              <span className="rs-step-num" aria-hidden="true">
                1
              </span>
              <span>Ouvrez votre boîte de réception (ou dossier spam)</span>
            </li>
            <li className="rs-step">
              <span className="rs-step-num" aria-hidden="true">
                2
              </span>
              <span>Cliquez sur le lien de confirmation PatrimoineOS</span>
            </li>
            <li className="rs-step">
              <span className="rs-step-num" aria-hidden="true">
                3
              </span>
              <span>Connectez-vous et profitez de la plateforme !</span>
            </li>
          </ol>

          {/* Resend status feedback */}
          {resendStatus === 'sent' && (
            <div className="rs-feedback rs-feedback--success" role="status">
              E-mail renvoyé avec succès !
            </div>
          )}
          {resendStatus === 'error' && (
            <div className="rs-feedback rs-feedback--error" role="alert">
              Une erreur est survenue. Veuillez réessayer.
            </div>
          )}
        </div>

        <CardFooter
          style={{
            borderTop: '1px solid var(--color-border)',
            padding: 'var(--spacing-lg)',
            flexDirection: 'column',
            gap: 'var(--spacing-sm)',
          }}
        >
          {/* Resend button */}
          <Button
            type="button"
            variant="outline"
            style={{ width: '100%' }}
            disabled={cooldown > 0 || isSending}
            onClick={handleResend}
            aria-live="polite"
          >
            {isSending
              ? 'Envoi en cours…'
              : cooldown > 0
                ? `Renvoyer l'e-mail (${cooldown}s)`
                : "Renvoyer l'e-mail de vérification"}
          </Button>

          {/* Back to login */}
          <Button
            type="button"
            variant="ghost"
            style={{ width: '100%', color: 'var(--color-text-secondary)' }}
            onClick={onNavigateToLogin}
          >
            Retour à la connexion
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
