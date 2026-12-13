import React, { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui/Icon';
import { useAuthStore } from '../../store/authStore';
import { Card, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { getApiErrorMessage } from '../../services/apiError';
import {
  GOOGLE_ERROR_MESSAGES,
  completeGoogleSignIn,
  googleSignInUrl,
} from '../../services/googleAuthService';
import './MagicLinkPage.css';

interface OAuthCallbackPageProps {
  onLoginSuccess: () => void;
  onNavigateToLogin: () => void;
}

type Status = 'verifying' | '2fa' | 'signup' | 'error';

let lastFragment = new URLSearchParams();

/**
 * Lit le fragment puis l'efface : le ticket ne reste ni dans l'URL ni dans
 * l'historique. Le résultat est gardé pour un second rendu (mode strict).
 */
function readFragment(): URLSearchParams {
  if (window.location.hash) {
    lastFragment = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(null, '', window.location.pathname);
  }
  return lastFragment;
}

const isTwoFactorRequired = (err: unknown) =>
  (err as { response?: { data?: { code?: string } } }).response?.data?.code ===
  'TWO_FACTOR_REQUIRED';

/** Retour de « Continuer avec Google » : échange le ticket contre la session. */
export default function OAuthCallbackPage({
  onLoginSuccess,
  onNavigateToLogin,
}: OAuthCallbackPageProps) {
  const { login } = useAuthStore();
  const [fragment] = useState(readFragment);
  const ticket = fragment.get('ticket');
  const providerError = fragment.get('error');

  // Compte Google inconnu depuis la page de connexion : on propose de créer
  // le compte (il faut seulement choisir le profil) plutôt qu'une impasse.
  const [status, setStatus] = useState<Status>(
    providerError === 'ACCOUNT_NOT_FOUND'
      ? 'signup'
      : ticket && !providerError
        ? 'verifying'
        : 'error',
  );
  const [errorMessage, setErrorMessage] = useState(
    providerError
      ? (GOOGLE_ERROR_MESSAGES[providerError] ?? GOOGLE_ERROR_MESSAGES.GOOGLE_ERROR)
      : ticket
        ? ''
        : 'Aucune information de connexion n’a été reçue. Veuillez recommencer.',
  );
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const started = useRef(false);

  const finish = async (code?: string) => {
    if (!ticket) return;
    try {
      const { user, accessToken } = await completeGoogleSignIn(ticket, code);
      login(user, accessToken, '');
      onLoginSuccess();
    } catch (err) {
      if (isTwoFactorRequired(err)) {
        setStatus('2fa');
        return;
      }
      if (code) {
        setTwoFactorError(getApiErrorMessage(err, 'Code d’authentification invalide.'));
        return;
      }
      setErrorMessage(
        getApiErrorMessage(err, 'La connexion Google a échoué. Veuillez recommencer.'),
      );
      setStatus('error');
    }
  };

  useEffect(() => {
    // Un ticket ne sert qu'une fois : pas de second échange (StrictMode).
    if (started.current || status !== 'verifying') return;
    started.current = true;
    void finish();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (twoFactorCode.length !== 6) {
      setTwoFactorError('Veuillez saisir votre code à 6 chiffres.');
      return;
    }
    setTwoFactorError('');
    setSubmitting(true);
    try {
      await finish(twoFactorCode);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="magic-link-container">
      <Card className="magic-link-card">
        <div className="magic-link-card-body">
          {status === 'verifying' && (
            <div className="magic-link-status-container" role="status" aria-live="polite">
              <span className="magic-link-status-icon magic-link-icon-spinner" aria-hidden="true">
                <Icon name="clock" size={22} />
              </span>
              <h1 className="magic-link-title">Connexion avec Google…</h1>
              <p className="magic-link-subtitle">Nous ouvrons votre session sécurisée.</p>
            </div>
          )}

          {status === '2fa' && (
            <div className="magic-link-status-container">
              <span className="magic-link-status-icon" aria-hidden="true">
                <Icon name="shield" size={28} />
              </span>
              <h1 className="magic-link-title">Double Authentification</h1>
              <p className="magic-link-subtitle">
                Votre compte est sécurisé par la 2FA. Saisissez votre code TOTP à 6 chiffres.
              </p>
              <form onSubmit={handleTwoFactor} className="magic-link-2fa-form" noValidate>
                <Input
                  label="Code TOTP à 6 chiffres"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                  error={twoFactorError}
                  autoFocus
                  required
                />
                <Button
                  type="submit"
                  variant="primary"
                  style={{ width: '100%' }}
                  disabled={submitting}
                >
                  {submitting ? 'Vérification…' : 'Valider et me connecter'}
                </Button>
              </form>
            </div>
          )}

          {status === 'signup' && (
            <div className="magic-link-status-container">
              <span className="magic-link-status-icon" aria-hidden="true">
                <Icon name="userPlus" size={28} />
              </span>
              <h1 className="magic-link-title">Créer votre compte</h1>
              <p className="magic-link-subtitle">
                Ce compte Google n’est encore relié à aucun compte PatrimoineOS. Choisissez votre
                profil pour le créer : Google vous demandera de confirmer le compte à utiliser.
              </p>
              <ul className="oauth-role-choices">
                <li>
                  <a className="oauth-role-choice" href={googleSignInUrl('OWNER')}>
                    <span className="oauth-role-icon" aria-hidden="true">
                      <Icon name="building" size={22} />
                    </span>
                    <span className="oauth-role-text">
                      <span className="oauth-role-name">Je suis propriétaire</span>
                      <span className="oauth-role-desc">Je gère mes biens, baux et loyers.</span>
                    </span>
                    <Icon name="arrowRight" size={18} />
                  </a>
                </li>
                <li>
                  <a className="oauth-role-choice" href={googleSignInUrl('TENANT')}>
                    <span className="oauth-role-icon" aria-hidden="true">
                      <Icon name="users" size={22} />
                    </span>
                    <span className="oauth-role-text">
                      <span className="oauth-role-name">Je suis locataire</span>
                      <span className="oauth-role-desc">
                        Je suis mon logement, mes loyers et mes quittances.
                      </span>
                    </span>
                    <Icon name="arrowRight" size={18} />
                  </a>
                </li>
              </ul>
            </div>
          )}

          {status === 'error' && (
            <div className="magic-link-status-container">
              <span className="magic-link-status-icon is-error" aria-hidden="true">
                <Icon name="alert" size={28} />
              </span>
              <h1 className="magic-link-title">Connexion Google impossible</h1>
              <p className="magic-link-subtitle" role="alert">
                {errorMessage}
              </p>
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
          <Button
            type="button"
            variant="outline"
            style={{ width: '100%' }}
            onClick={onNavigateToLogin}
          >
            Retour à la page de connexion
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
