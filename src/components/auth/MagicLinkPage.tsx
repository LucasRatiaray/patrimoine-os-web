import React, { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { apiClient } from '../../services/apiClient';
import { useAuthStore } from '../../store/authStore';
import { Card, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { User, UserRole } from '../../types/api';
import './MagicLinkPage.css';

interface MagicLinkPageProps {
  onLoginSuccess: () => void;
  onNavigateToLogin: () => void;
}

type VerificationStatus = 'verifying' | '2fa' | 'success' | 'error' | 'no-token';

const AUTO_REDIRECT_SECONDS = 3;

export default function MagicLinkPage({ onLoginSuccess, onNavigateToLogin }: MagicLinkPageProps) {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');

  const { login } = useAuthStore();
  const [status, setStatus] = useState<VerificationStatus>('verifying');
  const [errorMessage, setErrorMessage] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');
  const [isSubmitting2FA, setIsSubmitting2FA] = useState(false);
  const [countdown, setCountdown] = useState(AUTO_REDIRECT_SECONDS);

  const verifyToken = async (code?: string) => {
    if (!token) {
      setStatus('no-token');
      return;
    }

    try {
      const response = await apiClient.post<{
        accessToken: string;
        refreshToken?: string;
        user?: {
          id: string;
          email: string;
          firstName: string;
          lastName: string;
          role: string;
          emailVerifiedAt?: string | null;
          twoFactorEnabled?: boolean;
        };
      }>('/auth/magic-link/verify', {
        token,
        twoFactorCode: code || undefined,
      });

      const { accessToken, refreshToken, user: rawUser } = response.data;

      const user: User = {
        id: rawUser?.id || 'usr_magic',
        email: rawUser?.email || '',
        firstName: rawUser?.firstName || 'Utilisateur',
        lastName: rawUser?.lastName || '',
        role: (rawUser?.role?.toUpperCase() || 'OWNER') as UserRole,
        status: 'ACTIVE',
        isEmailVerified: true,
        twoFactorEnabled: rawUser?.twoFactorEnabled ?? false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      login(user, accessToken, refreshToken || '');
      setStatus('success');
    } catch (err: unknown) {
      const axiosError = err as {
        response?: {
          status?: number;
          data?: { code?: string; message?: string };
        };
      };

      // Seul le code d'erreur signale une demande de code : le message de
      // l'erreur « code invalide » contient aussi « deux facteurs ».
      if (axiosError.response?.data?.code === 'TWO_FACTOR_REQUIRED') {
        setStatus('2fa');
        return;
      }

      if (status === '2fa') {
        setTwoFactorError(
          axiosError.response?.data?.message || 'Code d’authentification invalide ou expiré.',
        );
        return;
      }

      setErrorMessage(
        axiosError.response?.data?.message ||
          'Ce lien magique est invalide, a déjà été utilisé ou a expiré.',
      );
      setStatus('error');
    }
  };

  useEffect(() => {
    verifyToken();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== 'success') return;
    if (countdown <= 0) {
      onLoginSuccess();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [status, countdown, onLoginSuccess]);

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFactorCode || twoFactorCode.length !== 6) {
      setTwoFactorError('Veuillez saisir votre code à 6 chiffres.');
      return;
    }

    setTwoFactorError('');
    setIsSubmitting2FA(true);
    try {
      await verifyToken(twoFactorCode);
    } finally {
      setIsSubmitting2FA(false);
    }
  };

  const renderContent = () => {
    switch (status) {
      case 'verifying':
        return (
          <div className="magic-link-status-container">
            <span className="magic-link-status-icon magic-link-icon-spinner" aria-hidden="true">
              <Icon name="clock" size={22} />
            </span>
            <h1 className="magic-link-title">Connexion magique en cours…</h1>
            <p className="magic-link-subtitle">
              Nous validons votre lien de connexion sécurisé, merci de patienter.
            </p>
          </div>
        );

      case '2fa':
        return (
          <div className="magic-link-status-container">
            <span className="magic-link-status-icon" aria-hidden="true">
              <Icon name="shield" size={28} />
            </span>
            <h1 className="magic-link-title">Double Authentification</h1>
            <p className="magic-link-subtitle">
              Votre compte est sécurisé par la 2FA. Veuillez saisir votre code TOTP à 6 chiffres.
            </p>

            <form onSubmit={handle2FASubmit} className="magic-link-2fa-form" noValidate>
              <Input
                label="Code TOTP à 6 chiffres"
                type="text"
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
                disabled={isSubmitting2FA}
              >
                {isSubmitting2FA ? 'Vérification…' : 'Valider et me connecter'}
              </Button>
            </form>
          </div>
        );

      case 'success':
        return (
          <div className="magic-link-status-container">
            <span className="magic-link-status-icon" aria-hidden="true">
              <Icon name="send" size={28} />
            </span>
            <h1 className="magic-link-title">Connexion réussie !</h1>
            <p className="magic-link-subtitle">
              Bienvenue sur PatrimoineOS. Votre session sécurisée est active.
            </p>
            <div className="magic-link-redirect-badge" role="status" aria-live="polite">
              Redirection vers votre tableau de bord dans <strong>{countdown}</strong>s…
            </div>
          </div>
        );

      case 'error':
        return (
          <div className="magic-link-status-container">
            <span className="magic-link-status-icon" aria-hidden="true">
              <Icon name="close" size={22} />
            </span>
            <h1 className="magic-link-title">Lien invalide ou expiré</h1>
            <p className="magic-link-subtitle">{errorMessage}</p>
            <div className="magic-link-error-badge" role="note">
              Pour des raisons de sécurité, les liens magiques sont valables 15 minutes et ne
              peuvent être utilisés qu'une seule fois.
            </div>
          </div>
        );

      case 'no-token':
        return (
          <div className="magic-link-status-container">
            <span className="magic-link-status-icon is-error" aria-hidden="true">
              <Icon name="alert" size={28} />
            </span>
            <h1 className="magic-link-title">Lien manquant</h1>
            <p className="magic-link-subtitle">
              Aucun jeton de connexion n'a été trouvé dans l'adresse. Veuillez utiliser le lien reçu
              dans votre e-mail.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="magic-link-container">
      <Card className="magic-link-card">
        <div className="magic-link-card-body">{renderContent()}</div>

        <CardFooter
          style={{
            borderTop: '1px solid var(--color-border)',
            padding: 'var(--spacing-lg)',
            flexDirection: 'column',
            gap: 'var(--spacing-sm)',
          }}
        >
          {status === 'success' ? (
            <Button
              type="button"
              variant="primary"
              style={{ width: '100%' }}
              onClick={onLoginSuccess}
            >
              Accéder au tableau de bord immédiatement
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              style={{ width: '100%' }}
              onClick={onNavigateToLogin}
            >
              Retour à la page de connexion
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
