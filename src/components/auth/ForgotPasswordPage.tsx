import React, { useState } from 'react';
import { Icon } from '../ui/Icon';
import { apiClient } from '../../services/apiClient';
import { getApiErrorMessage } from '../../services/apiError';
import { Card, CardFooter } from '../ui/Card';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import './LoginPage.css';

interface ForgotPasswordPageProps {
  onNavigateToLogin: () => void;
}

export default function ForgotPasswordPage({ onNavigateToLogin }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);

  const validateForm = () => {
    if (!email) {
      setError("L'adresse e-mail est requise.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("L'adresse e-mail n'est pas valide.");
      return false;
    }
    setError('');
    return true;
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      await apiClient.post('/auth/forgot-password', { email });
      setResetEmailSent(true);
    } catch (err) {
      // Pas de faux succès : sans réponse de l'API, aucun e-mail n'est parti.
      setError(getApiErrorMessage(err, 'L’envoi a échoué. Veuillez réessayer.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-container">
      <Card className="login-card">
        <form onSubmit={handleForgotPasswordSubmit} noValidate>
          <div style={{ padding: 'var(--spacing-lg) var(--spacing-lg) 0 var(--spacing-lg)' }}>
            <h1 className="login-title">Mot de passe oublié</h1>

            {resetEmailSent ? (
              <div className="reset-success-container">
                <span className="reset-success-icon" aria-hidden="true">
                  <Icon name="mail" size={28} />
                </span>
                <p className="reset-success-text">
                  Si un compte existe pour <strong>{email}</strong>, un e-mail contenant les
                  instructions de réinitialisation de mot de passe a été envoyé.
                </p>
              </div>
            ) : (
              <>
                <p className="login-subtitle">
                  Entrez votre adresse e-mail pour recevoir un lien de réinitialisation.
                </p>

                {error && (
                  <div className="login-error-alert" role="alert">
                    <Icon name="alert" size={18} />
                    <span>{error}</span>
                  </div>
                )}

                <div className="login-fields">
                  <Input
                    label="Adresse e-mail"
                    type="email"
                    placeholder="exemple@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={error}
                    required
                  />
                </div>
              </>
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
            {!resetEmailSent && (
              <Button
                type="submit"
                variant="primary"
                style={{ width: '100%' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Envoi...' : 'Envoyer les instructions'}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              style={{ width: '100%' }}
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
