import React, { useState } from 'react';
import { Icon } from '../ui/Icon';
import { apiClient } from '../../services/apiClient';
import { Card, CardFooter } from '../ui/Card';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import './LoginPage.css';

interface ResetPasswordPageProps {
  onNavigateToLogin: () => void;
  onNavigateToForgotPassword: () => void;
}

interface StrengthRule {
  id: string;
  label: string;
  met: boolean;
}

export default function ResetPasswordPage({
  onNavigateToLogin,
  onNavigateToForgotPassword,
}: ResetPasswordPageProps) {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') ?? '';
  const email = params.get('email') ?? '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    password?: string;
    confirmPassword?: string;
    general?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Strength rules matching backend (>=12, upper, lower, digit, special)
  const rules: StrengthRule[] = [
    { id: 'length', label: 'Au moins 12 caractères', met: password.length >= 12 },
    { id: 'upper', label: 'Une lettre majuscule (A-Z)', met: /[A-Z]/.test(password) },
    { id: 'lower', label: 'Une lettre minuscule (a-z)', met: /[a-z]/.test(password) },
    { id: 'digit', label: 'Un chiffre (0-9)', met: /[0-9]/.test(password) },
    { id: 'special', label: 'Un caractère spécial', met: /[^A-Za-z0-9]/.test(password) },
  ];

  const strengthScore = rules.filter((r) => r.met).length;

  const validate = () => {
    const errs: typeof errors = {};
    if (!password) {
      errs.password = 'Le mot de passe est requis.';
    } else if (password.length < 12) {
      errs.password = 'Le mot de passe doit contenir au moins 12 caractères.';
    } else if (strengthScore < 4) {
      errs.password = 'Veuillez respecter les critères de complexité du mot de passe.';
    }

    if (!confirmPassword) {
      errs.confirmPassword = 'Veuillez confirmer votre mot de passe.';
    } else if (password !== confirmPassword) {
      errs.confirmPassword = 'Les mots de passe ne correspondent pas.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setErrors({
        general: 'Jeton de réinitialisation manquant ou invalide. Veuillez refaire une demande.',
      });
      return;
    }
    if (!validate()) return;

    setIsSubmitting(true);
    setErrors({});

    try {
      await apiClient.post('/auth/reset-password', {
        token,
        password,
      });
      setIsSuccess(true);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      if (axiosError.response?.data?.message) {
        setErrors({ general: axiosError.response.data.message });
      } else {
        setErrors({
          general: 'Le lien est invalide ou a expiré. Veuillez demander un nouveau lien.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="login-container">
        <Card className="login-card">
          <div style={{ padding: 'var(--spacing-lg)' }}>
            <h1 className="login-title">Lien invalide</h1>
            <p className="login-subtitle">
              Aucun jeton de réinitialisation n'a été trouvé dans l'URL.
            </p>
            <div className="login-error-alert" role="alert">
              <Icon name="alert" size={18} />
              <span>Le lien utilisé est invalide ou incomplet.</span>
            </div>
            <Button
              type="button"
              variant="primary"
              style={{ width: '100%', marginTop: 'var(--spacing-md)' }}
              onClick={onNavigateToForgotPassword}
            >
              Demander un nouveau lien
            </Button>
            <Button
              type="button"
              variant="ghost"
              style={{ width: '100%', marginTop: 'var(--spacing-sm)' }}
              onClick={onNavigateToLogin}
            >
              Retour à la connexion
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="login-container">
        <Card className="login-card">
          <div style={{ padding: 'var(--spacing-lg)', textAlign: 'center' }}>
            <span className="reset-success-icon" aria-hidden="true">
              <Icon name="check" size={28} />
            </span>
            <h1 className="login-title">Mot de passe mis à jour !</h1>
            <p className="login-subtitle">
              Votre mot de passe a été modifié avec succès. Vous pouvez maintenant vous connecter à
              votre compte.
            </p>
            <Button
              type="button"
              variant="primary"
              style={{ width: '100%', marginTop: 'var(--spacing-md)' }}
              onClick={onNavigateToLogin}
            >
              Se connecter maintenant
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="login-container">
      <Card className="login-card">
        <form onSubmit={handleSubmit} noValidate>
          <div style={{ padding: 'var(--spacing-lg) var(--spacing-lg) 0 var(--spacing-lg)' }}>
            <h1 className="login-title">Nouveau mot de passe</h1>
            <p className="login-subtitle">
              {email ? `Pour le compte ${email}` : 'Choisissez un mot de passe robuste.'}
            </p>

            {errors.general && (
              <div className="login-error-alert" role="alert">
                <Icon name="alert" size={18} />
                <span>{errors.general}</span>
              </div>
            )}

            <div className="login-fields">
              <Input
                label="Nouveau mot de passe"
                type="password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                required
              />

              <Input
                label="Confirmer le mot de passe"
                type="password"
                placeholder="••••••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={errors.confirmPassword}
                required
              />
            </div>

            <div style={{ marginTop: 'var(--spacing-md)', fontSize: 'var(--font-size-xs)' }}>
              <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                Exigences de sécurité :
              </span>
              <ul
                style={{
                  margin: 'var(--spacing-xs) 0',
                  paddingLeft: '20px',
                  color: 'var(--color-text-muted)',
                }}
              >
                {rules.map((rule) => (
                  <li
                    key={rule.id}
                    style={{
                      color: rule.met ? 'var(--color-success)' : undefined,
                      transition: 'color var(--transition-fast)',
                    }}
                  >
                    {rule.met ? '✓ ' : '• '}
                    {rule.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <CardFooter
            style={{
              padding: 'var(--spacing-lg)',
              flexDirection: 'column',
              gap: 'var(--spacing-sm)',
            }}
          >
            <Button
              type="submit"
              variant="primary"
              style={{ width: '100%' }}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer le nouveau mot de passe'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              style={{ width: '100%', color: 'var(--color-text-secondary)' }}
              onClick={onNavigateToLogin}
            >
              Retour à la connexion
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
