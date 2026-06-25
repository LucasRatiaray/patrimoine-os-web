import React, { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { apiClient } from '../../services/apiClient';
import { Card, CardFooter } from '../ui/Card';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import type { User } from '../../types/api';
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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validate form
  const validateForm = () => {
    const newErrors: typeof errors = {};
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

    try {
      // Attempt backend login
      const response = await apiClient.post<{
        user: User;
        accessToken: string;
        refreshToken: string;
      }>('/auth/login', { email, password });

      const { user, accessToken, refreshToken } = response.data;

      if (user.status === 'SUSPENDED') {
        setErrors({ general: 'Ce compte est suspendu. Veuillez contacter un administrateur.' });
        setIsSubmitting(false);
        return;
      }

      login(user, accessToken, refreshToken);
      onLoginSuccess();
    } catch (err: unknown) {
      // Fallback to mock accounts if offline or backend is not running
      const mockUserMatch = MOCK_USERS.find(
        (u) => u.email === email && u.passwordHash === password,
      );

      if (mockUserMatch) {
        if (mockUserMatch.user.status === 'SUSPENDED') {
          setErrors({ general: 'Ce compte est suspendu. Veuillez contacter un administrateur.' });
        } else {
          login(mockUserMatch.user, mockUserMatch.accessToken, mockUserMatch.refreshToken);
          onLoginSuccess();
        }
      } else {
        // If it was an API response error, read it
        const axiosError = err as { response?: { data?: { message?: string } } };
        if (axiosError.response?.data?.message) {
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
            <h1 className="login-title">Connexion</h1>
            <p className="login-subtitle">Connectez-vous à votre espace PatrimoineOS.</p>

            {errors.general && (
              <div className="login-error-alert" role="alert">
                <span>⚠️ {errors.general}</span>
              </div>
            )}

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
          </div>

          <CardFooter style={{ borderTop: 'none', padding: 'var(--spacing-lg)' }}>
            <Button
              type="submit"
              variant="primary"
              style={{ width: '100%' }}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Connexion en cours...' : 'Se connecter'}
            </Button>
            <div className="register-redirect">
              Nouveau sur PatrimoineOS ?{' '}
              <button
                type="button"
                className="inline-redirect-btn"
                onClick={onNavigateToRegister}
              >
                Créer un compte
              </button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
