import React, { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { apiClient } from '../../services/apiClient';
import { Card, CardFooter } from '../ui/Card';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import type { User, UserRole } from '../../types/api';
import './LoginPage.css';

interface LoginPageProps {
  onLoginSuccess: () => void;
  onNavigateToRegister: () => void;
  onNavigateToForgotPassword: () => void;
}

// Mock users to fall back on if API is offline
const MOCK_USERS: Array<{
  email: string;
  passwordHash: string;
  user: User;
  accessToken: string;
  refreshToken: string;
}> = [
  {
    email: 'owner@example.com',
    passwordHash: 'Password123!',
    user: {
      id: 'usr_owner_1',
      email: 'owner@example.com',
      firstName: 'Jean',
      lastName: 'Dupont',
      role: 'OWNER',
      status: 'ACTIVE',
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    accessToken: 'mock_owner_access_token',
    refreshToken: 'mock_owner_refresh_token',
  },
  {
    email: 'tenant@example.com',
    passwordHash: 'Password123!',
    user: {
      id: 'usr_tenant_1',
      email: 'tenant@example.com',
      firstName: 'Marc',
      lastName: 'Loca',
      role: 'TENANT',
      status: 'ACTIVE',
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    accessToken: 'mock_tenant_access_token',
    refreshToken: 'mock_tenant_refresh_token',
  },
  {
    email: 'admin@example.com',
    passwordHash: 'Password123!',
    user: {
      id: 'usr_admin_1',
      email: 'admin@example.com',
      firstName: 'Sophie',
      lastName: 'Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    accessToken: 'mock_admin_access_token',
    refreshToken: 'mock_admin_refresh_token',
  },
  {
    email: 'blocked@example.com',
    passwordHash: 'Password123!',
    user: {
      id: 'usr_blocked_1',
      email: 'blocked@example.com',
      firstName: 'Pierre',
      lastName: 'Bloque',
      role: 'TENANT',
      status: 'SUSPENDED',
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    accessToken: 'mock_blocked_access_token',
    refreshToken: 'mock_blocked_refresh_token',
  },
];

export default function LoginPage({
  onLoginSuccess,
  onNavigateToRegister,
  onNavigateToForgotPassword,
}: LoginPageProps) {
  const { login } = useAuthStore();
  const [loginMode, setLoginMode] = useState<'password' | 'magic-link'>('password');
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [isTwoFactorStep, setIsTwoFactorStep] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; twoFactorCode?: string; general?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validate form
  const validateForm = () => {
    const newErrors: typeof errors = {};

    if (isTwoFactorStep) {
      if (!twoFactorCode || twoFactorCode.length !== 6) {
        newErrors.twoFactorCode = 'Veuillez saisir votre code à 6 chiffres.';
      }
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    }

    if (loginMode === 'magic-link') {
      if (!email) {
        newErrors.email = "L'adresse e-mail est requise.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        newErrors.email = "L'adresse e-mail n'est pas valide.";
      }
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    }

    if (!email) {
      newErrors.email = "L'adresse e-mail est requise.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "L'adresse e-mail n'est pas valide.";
    }

    if (!password) {
      newErrors.password = 'Le mot de passe est requis.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setErrors({});

    if (loginMode === 'magic-link') {
      try {
        await apiClient.post('/auth/magic-link/request', { email });
        setMagicLinkSent(true);
      } catch (err: unknown) {
        const axiosError = err as {
          response?: { data?: { message?: string } };
        };
        if (axiosError.response?.data?.message) {
          setErrors({ general: axiosError.response.data.message });
        } else {
          // Offline / demo fallback
          setMagicLinkSent(true);
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    try {
      // Attempt backend login
      const payload: { email: string; password: string; twoFactorCode?: string } = {
        email,
        password,
      };
      if (isTwoFactorStep && twoFactorCode) {
        payload.twoFactorCode = twoFactorCode;
      }

      const response = await apiClient.post<{
        user?: User;
        accessToken: string;
        refreshToken?: string;
      }>('/auth/login', payload);

      const { accessToken, refreshToken } = response.data;
      let user: User | null = response.data.user || null;

      if (!user && accessToken) {
        const meRes = await apiClient.get<{
          id: string;
          email: string;
          firstName: string;
          lastName: string;
          role: string;
          emailVerifiedAt: string | null;
          twoFactorEnabled?: boolean;
        }>('/auth/me', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        const me = meRes.data;
        user = {
          id: me.id,
          email: me.email,
          firstName: me.firstName,
          lastName: me.lastName,
          role: (me.role?.toUpperCase() || 'OWNER') as UserRole,
          status: 'ACTIVE',
          isEmailVerified: Boolean(me.emailVerifiedAt),
          twoFactorEnabled: me.twoFactorEnabled ?? false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }

      if (!user) {
        throw new Error('Profil utilisateur introuvable.');
      }

      if (user.status === 'SUSPENDED') {
        setErrors({ general: 'Ce compte est suspendu. Veuillez contacter un administrateur.' });
        setIsSubmitting(false);
        return;
      }

      login(user, accessToken, refreshToken || '');
      onLoginSuccess();
    } catch (err: unknown) {
      const axiosError = err as {
        response?: {
          status?: number;
          data?: { message?: string; code?: string };
        };
      };

      if (
        axiosError.response?.data?.code === 'TWO_FACTOR_REQUIRED' ||
        axiosError.response?.data?.message?.includes('deux facteurs')
      ) {
        setIsTwoFactorStep(true);
        setErrors({});
        setIsSubmitting(false);
        return;
      }

      // Fallback to mock accounts if offline or backend is not running
      const mockUserMatch = MOCK_USERS.find(
        (u) => u.email === email && u.passwordHash === password,
      );

      if (mockUserMatch && !axiosError.response) {
        if (mockUserMatch.user.status === 'SUSPENDED') {
          setErrors({ general: 'Ce compte est suspendu. Veuillez contacter un administrateur.' });
        } else {
          login(mockUserMatch.user, mockUserMatch.accessToken, mockUserMatch.refreshToken);
          onLoginSuccess();
        }
      } else {
        if (axiosError.response?.status === 423) {
          setErrors({
            general:
              axiosError.response.data?.message ||
              'Compte temporairement bloqué pendant 15 minutes suite à 5 tentatives infructueuses (Sécurité CNIL).',
          });
        } else if (axiosError.response?.data?.message) {
          setErrors({ general: axiosError.response.data.message });
        } else {
          setErrors({ general: 'Identifiants incorrects ou serveur indisponible.' });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-container">
      <Card className="login-card">
        <form onSubmit={handleLoginSubmit} noValidate>
          <div style={{ padding: 'var(--spacing-lg) var(--spacing-lg) 0 var(--spacing-lg)' }}>
            <h1 className="login-title">
              {isTwoFactorStep ? 'Double Authentification' : 'Connexion'}
            </h1>
            <p className="login-subtitle">
              {isTwoFactorStep
                ? 'Saisissez le code à 6 chiffres affiché sur votre application Google Authenticator ou Microsoft Authenticator.'
                : loginMode === 'magic-link'
                  ? 'Recevez un lien de connexion instantané par e-mail, sans mot de passe.'
                  : 'Connectez-vous à votre espace PatrimoineOS.'}
            </p>

            {!isTwoFactorStep && (
              <div className="login-mode-tabs" role="tablist" aria-label="Mode de connexion">
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === 'password'}
                  className={`login-mode-tab ${loginMode === 'password' ? 'active' : ''}`}
                  onClick={() => {
                    setLoginMode('password');
                    setErrors({});
                  }}
                >
                  🔑 Mot de passe
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === 'magic-link'}
                  className={`login-mode-tab ${loginMode === 'magic-link' ? 'active' : ''}`}
                  onClick={() => {
                    setLoginMode('magic-link');
                    setErrors({});
                  }}
                >
                  ✨ Lien magique
                </button>
              </div>
            )}

            {errors.general && (
              <div className="login-error-alert" role="alert">
                <span>⚠️ {errors.general}</span>
                {(errors.general.includes('expiré') || errors.general.includes('verrouillé') || errors.general.includes('bloqué')) && (
                  <button
                    type="button"
                    onClick={onNavigateToForgotPassword}
                    style={{
                      display: 'block',
                      marginTop: 'var(--spacing-xs)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-brand)',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-xs)',
                      padding: 0,
                      fontWeight: 600,
                    }}
                  >
                    Demander la réinitialisation de mon mot de passe
                  </button>
                )}
              </div>
            )}

            {isTwoFactorStep ? (
              <div className="login-fields">
                <Input
                  label="Code TOTP à 6 chiffres"
                  type="text"
                  placeholder="123456"
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                  error={errors.twoFactorCode}
                  autoFocus
                  required
                />
              </div>
            ) : loginMode === 'magic-link' ? (
              magicLinkSent ? (
                <div className="magic-link-sent-card">
                  <div className="magic-link-sent-icon" aria-hidden="true">
                    ✨
                  </div>
                  <h3 className="magic-link-sent-title">Lien magique envoyé !</h3>
                  <p className="magic-link-sent-desc">
                    Un e-mail contenant votre lien de connexion sécurisé a été expédié à{' '}
                    <strong>{email}</strong>. Cliquez dessus pour vous connecter immédiatement.
                  </p>
                  <p
                    style={{
                      margin: 'var(--spacing-xs) 0 0 0',
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-text-muted)',
                      fontStyle: 'italic',
                    }}
                  >
                    💡 En local, retrouvez cet e-mail dans{' '}
                    <a
                      href="http://localhost:8026"
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--color-brand)', textDecoration: 'underline' }}
                    >
                      Mailpit (port 8026)
                    </a>.
                  </p>
                </div>
              ) : (
                <div className="login-fields">
                  <Input
                    label="Adresse e-mail"
                    type="email"
                    placeholder="exemple@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={errors.email}
                    required
                    autoFocus
                  />
                  <p
                    style={{
                      margin: 0,
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-text-secondary)',
                      lineHeight: 1.4,
                    }}
                  >
                    Nous vous enverrons un lien à usage unique valable 15 minutes. Aucun mot de
                    passe nécessaire.
                  </p>
                </div>
              )
            ) : (
              <div className="login-fields">
                <Input
                  label="Adresse e-mail"
                  type="email"
                  placeholder="exemple@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                  required
                />

                <div className="password-field-container">
                  <Input
                    label="Mot de passe"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                    required
                  />
                  <button
                    type="button"
                    className="forgot-password-link"
                    onClick={onNavigateToForgotPassword}
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
              </div>
            )}
          </div>

          <CardFooter
            style={{
              borderTop: 'none',
              padding: 'var(--spacing-lg)',
              flexDirection: 'column',
              gap: 'var(--spacing-sm)',
            }}
          >
            {loginMode === 'magic-link' && magicLinkSent ? (
              <>
                <Button
                  type="button"
                  variant="primary"
                  style={{ width: '100%' }}
                  disabled={isSubmitting}
                  onClick={handleLoginSubmit}
                >
                  {isSubmitting ? 'Envoi en cours...' : 'Renvoyer le lien magique'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setMagicLinkSent(false);
                    setErrors({});
                  }}
                >
                  Utiliser une autre adresse e-mail
                </Button>
              </>
            ) : (
              <Button
                type="submit"
                variant="primary"
                style={{ width: '100%' }}
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? 'Vérification en cours...'
                  : isTwoFactorStep
                    ? 'Vérifier le code et se connecter'
                    : loginMode === 'magic-link'
                      ? 'Envoyer mon lien magique ✨'
                      : 'Se connecter'}
              </Button>
            )}

            {isTwoFactorStep ? (
              <Button
                type="button"
                variant="ghost"
                style={{ width: '100%' }}
                onClick={() => {
                  setIsTwoFactorStep(false);
                  setTwoFactorCode('');
                  setErrors({});
                }}
              >
                Retour aux identifiants
              </Button>
            ) : (
              <div className="register-redirect">
                Nouveau sur PatrimoineOS ?{' '}
                <button type="button" className="inline-redirect-btn" onClick={onNavigateToRegister}>
                  Créer un compte
                </button>
              </div>
            )}
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
