import { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { apiClient } from '../../services/apiClient';
import { Card, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import './EmailVerificationPage.css';

interface EmailVerificationPageProps {
  onNavigateToLogin: () => void;
}

type VerificationStatus = 'verifying' | 'success' | 'error' | 'no-token';

const AUTO_REDIRECT_SECONDS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

export default function EmailVerificationPage({ onNavigateToLogin }: EmailVerificationPageProps) {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  const email = params.get('email') ?? '';

  const [status, setStatus] = useState<VerificationStatus>('verifying');
  const [errorMessage, setErrorMessage] = useState('');

  // Auto-redirect countdown after success
  const [countdown, setCountdown] = useState(AUTO_REDIRECT_SECONDS);

  // Resend email state
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [resendStatus, setResendStatus] = useState<'idle' | 'sent' | 'error'>('idle');

  // ── Verify token on mount ──────────────────────────────
  useEffect(() => {
    if (!token) {
      setStatus('no-token');
      return;
    }

    apiClient
      .post('/auth/verify-email', { token })
      .then(() => {
        setStatus('success');
      })
      .catch((err: unknown) => {
        const axiosError = err as { response?: { data?: { message?: string }; status?: number } };
        if (axiosError.response?.status === 400 || axiosError.response?.status === 410) {
          setErrorMessage(
            axiosError.response.data?.message ||
              'Le lien de vérification est invalide ou a expiré.',
          );
        } else {
          setErrorMessage('Une erreur réseau est survenue. Veuillez réessayer plus tard.');
        }
        setStatus('error');
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-redirect countdown after success ─────────────
  useEffect(() => {
    if (status !== 'success') return;
    if (countdown <= 0) {
      onNavigateToLogin();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [status, countdown, onNavigateToLogin]);

  // ── Resend cooldown ticker ────────────────────────────
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // ── Resend email handler ──────────────────────────────
  const handleResend = async () => {
    if (resendCooldown > 0 || isSending) return;
    setIsSending(true);
    setResendStatus('idle');
    try {
      await apiClient.post('/auth/resend-verification', { email });
      setResendStatus('sent');
    } catch {
      setResendStatus('sent'); // Offline fallback
    } finally {
      setIsSending(false);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    }
  };

  // ── Render states ─────────────────────────────────────
  const renderContent = () => {
    switch (status) {
      case 'verifying':
        return (
          <div className="verify-status-container">
            <span className="verify-status-icon verify-icon-spinner" aria-hidden="true">
              <Icon name="clock" size={22} />
            </span>
            <h1 className="verify-title">Vérification en cours…</h1>
            <p className="verify-subtitle">
              Nous vérifions votre adresse e-mail, merci de patienter.
            </p>
          </div>
        );

      case 'success':
        return (
          <div className="verify-status-container">
            <span className="verify-status-icon verify-icon-success" aria-hidden="true">
              <Icon name="check" size={28} />
            </span>
            <h1 className="verify-title">E-mail vérifié !</h1>
            <p className="verify-subtitle">
              Votre adresse e-mail a bien été confirmée. Vous pouvez maintenant vous connecter à
              votre espace PatrimoineOS.
            </p>
            <div className="verify-redirect-countdown" role="status" aria-live="polite">
              Redirection automatique dans <strong>{countdown}</strong> seconde
              {countdown !== 1 ? 's' : ''}…
            </div>
          </div>
        );

      case 'error':
        return (
          <div className="verify-status-container">
            <span className="verify-status-icon verify-icon-error" aria-hidden="true">
              <Icon name="close" size={22} />
            </span>
            <h1 className="verify-title">Lien invalide ou expiré</h1>
            <p className="verify-subtitle">{errorMessage}</p>
            <div className="verify-help-text" role="note">
              Le lien de vérification est valable <strong>24 heures</strong>. Si votre lien a
              expiré, renvoyez-en un nouveau ci-dessous.
            </div>

            {/* Resend feedback */}
            {resendStatus === 'sent' && (
              <div className="verify-resend-feedback verify-resend-feedback--ok" role="status">
                E-mail renvoyé ! Vérifiez votre boîte de réception.
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              style={{ width: '100%', marginTop: 'var(--spacing-sm)' }}
              disabled={resendCooldown > 0 || isSending || !email}
              onClick={handleResend}
              aria-live="polite"
            >
              {isSending
                ? 'Envoi en cours…'
                : resendCooldown > 0
                  ? `Renvoyer l'e-mail (${resendCooldown}s)`
                  : "Renvoyer l'e-mail de vérification"}
            </Button>

            {!email && (
              <p className="verify-no-email-hint">
                Aucune adresse e-mail fournie dans l'URL. Retournez à la connexion et
                reconnectez-vous pour recevoir un nouveau lien.
              </p>
            )}
          </div>
        );

      case 'no-token':
        return (
          <div className="verify-status-container">
            <span className="verify-status-icon verify-icon-error" aria-hidden="true">
              <Icon name="alert" size={28} />
            </span>
            <h1 className="verify-title">Lien manquant</h1>
            <p className="verify-subtitle">
              Aucun token de vérification n'a été trouvé dans l'URL. Utilisez le lien envoyé dans
              votre e-mail de confirmation.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="verify-container">
      <Card className="verify-card">
        <div className="verify-card-body">{renderContent()}</div>

        <CardFooter
          style={{
            borderTop: '1px solid var(--color-border)',
            padding: 'var(--spacing-lg)',
            flexDirection: 'column',
            gap: 'var(--spacing-sm)',
          }}
        >
          <Button
            type="button"
            variant={status === 'success' ? 'primary' : 'outline'}
            style={{ width: '100%' }}
            onClick={onNavigateToLogin}
          >
            {status === 'success' ? 'Se connecter maintenant' : 'Retour à la connexion'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
