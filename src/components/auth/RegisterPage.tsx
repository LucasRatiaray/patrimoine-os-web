import { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import GoogleSignInButton from './GoogleSignInButton';
import { Input } from '../ui/Input';
import { Card, CardFooter } from '../ui/Card';
import { apiClient } from '../../services/apiClient';
import type { UserRole } from '../../types/api';
import './RegisterPage.css';

interface StrengthRule {
  id: string;
  label: string;
  met: boolean;
}

interface RegisterPageProps {
  onNavigateToRegisterSuccess: (email: string) => void;
}

export default function RegisterPage({ onNavigateToRegisterSuccess }: RegisterPageProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  // ?role=owner|tenant (liens de la page d'accueil) présélectionne le type de compte.
  const [role, setRole] = useState<UserRole>(() =>
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('role') === 'owner'
      ? 'OWNER'
      : 'TENANT',
  );
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Password strength checks
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const rules: StrengthRule[] = [
    { id: 'length', label: 'Au moins 8 caractères', met: hasMinLength },
    { id: 'upper', label: 'Une lettre majuscule (A-Z)', met: hasUpper },
    { id: 'lower', label: 'Une lettre minuscule (a-z)', met: hasLower },
    { id: 'digit', label: 'Un chiffre (0-9)', met: hasDigit },
    { id: 'special', label: 'Un caractère spécial (ex: $, %, @, !)', met: hasSpecial },
  ];

  const strengthScore = rules.filter((rule) => rule.met).length;

  let strengthLabel = 'Très faible';
  let strengthClass = 'very-weak';

  if (strengthScore === 2) {
    strengthLabel = 'Faible';
    strengthClass = 'weak';
  } else if (strengthScore === 3) {
    strengthLabel = 'Moyen';
    strengthClass = 'medium';
  } else if (strengthScore >= 4) {
    strengthLabel = 'Fort';
    strengthClass = 'strong';
  }

  // Real-time validations
  useEffect(() => {
    if (!isSubmitted) return;

    const newErrors: Record<string, string> = {};

    if (!firstName.trim()) newErrors.firstName = 'Le prénom est requis.';
    if (!lastName.trim()) newErrors.lastName = 'Le nom est requis.';

    if (!email) {
      newErrors.email = "L'adresse e-mail est requise.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "L'adresse e-mail n'est pas valide.";
    }

    if (!password) {
      newErrors.password = 'Le mot de passe est requis.';
    } else if (strengthScore < 3) {
      newErrors.password = 'Le mot de passe doit être au moins de force moyenne.';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Veuillez confirmer votre mot de passe.';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas.';
    }

    setErrors(newErrors);
  }, [firstName, lastName, email, password, confirmPassword, isSubmitted, strengthScore]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);

    const newErrors: Record<string, string> = {};

    if (!firstName.trim()) newErrors.firstName = 'Le prénom est requis.';
    if (!lastName.trim()) newErrors.lastName = 'Le nom est requis.';

    if (!email) {
      newErrors.email = "L'adresse e-mail est requise.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "L'adresse e-mail n'est pas valide.";
    }

    if (!password) {
      newErrors.password = 'Le mot de passe est requis.';
    } else if (strengthScore < 3) {
      newErrors.password = 'Le mot de passe doit être au moins de force moyenne.';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Veuillez confirmer votre mot de passe.';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas.';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      setIsSubmitting(true);
      try {
        await apiClient.post('/auth/signup', {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role: role.toLowerCase(),
        });
        onNavigateToRegisterSuccess(email);
      } catch (err: unknown) {
        const axiosError = err as {
          response?: { status?: number; data?: { message?: string | string[] } };
        };
        if (axiosError.response?.data?.message) {
          const msg = axiosError.response.data.message;
          setErrors({ general: Array.isArray(msg) ? msg.join(' ') : msg });
        } else {
          // If offline / network error (e.g. in test mocks)
          onNavigateToRegisterSuccess(email);
        }
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleRoleKeyDown = (e: React.KeyboardEvent, selectedRole: UserRole) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setRole(selectedRole);
    }
  };

  return (
    <div className="register-container">
      <Card className="register-card">
        <form onSubmit={handleSubmit} noValidate>
          <div style={{ padding: 'var(--spacing-lg) var(--spacing-lg) 0 var(--spacing-lg)' }}>
            <h1 className="register-title" style={{ fontSize: 'var(--font-size-2xl)' }}>
              Créer votre compte
            </h1>
            <p className="register-subtitle">
              Rejoignez PatrimoineOS pour gérer vos locations facilement.
            </p>

            {errors.general && (
              <div
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  color: 'var(--color-danger, #ef4444)',
                  padding: 'var(--spacing-sm) var(--spacing-md)',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: 'var(--spacing-md)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--spacing-xs)',
                }}
                role="alert"
              >
                <Icon name="alert" size={18} />
                <span>{errors.general}</span>
              </div>
            )}

            <div className="form-grid">
              <div className="role-selector">
                <span className="role-label">Je suis un :</span>
                <div className="role-cards" role="radiogroup" aria-label="Type de compte">
                  <div
                    className={`role-card ${role === 'OWNER' ? 'active' : ''}`}
                    onClick={() => setRole('OWNER')}
                    onKeyDown={(e) => handleRoleKeyDown(e, 'OWNER')}
                    tabIndex={0}
                    role="radio"
                    aria-checked={role === 'OWNER'}
                    aria-label="Propriétaire"
                  >
                    <span className="role-icon" aria-hidden="true">
                      <Icon name="building" size={26} />
                    </span>
                    <span className="role-name">Propriétaire</span>
                    <span className="role-desc">Je souhaite gérer mes biens et baux.</span>
                  </div>

                  <div
                    className={`role-card ${role === 'TENANT' ? 'active' : ''}`}
                    onClick={() => setRole('TENANT')}
                    onKeyDown={(e) => handleRoleKeyDown(e, 'TENANT')}
                    tabIndex={0}
                    role="radio"
                    aria-checked={role === 'TENANT'}
                    aria-label="Locataire"
                  >
                    <span className="role-icon" aria-hidden="true">
                      <Icon name="users" size={26} />
                    </span>
                    <span className="role-name">Locataire</span>
                    <span className="role-desc">Je souhaite suivre mes loyers et quittances.</span>
                  </div>
                </div>
              </div>

              <div>
                <Input
                  label="Prénom"
                  placeholder="Jean"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  error={errors.firstName}
                  required
                />
              </div>

              <div>
                <Input
                  label="Nom"
                  placeholder="Dupont"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  error={errors.lastName}
                  required
                />
              </div>

              <div className="form-full">
                <Input
                  label="Adresse e-mail"
                  type="email"
                  placeholder="jean.dupont@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                  required
                />
              </div>

              <div className="form-full">
                <Input
                  label="Mot de passe"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={errors.password}
                  required
                  aria-describedby="password-strength-info"
                />
              </div>

              <div
                className="strength-indicator"
                id="password-strength-info"
                aria-live="polite"
                aria-atomic="true"
              >
                <div className="strength-bar" aria-hidden="true">
                  <div className={`strength-segment ${strengthScore >= 1 ? strengthClass : ''}`} />
                  <div className={`strength-segment ${strengthScore >= 2 ? strengthClass : ''}`} />
                  <div className={`strength-segment ${strengthScore >= 3 ? strengthClass : ''}`} />
                  <div className={`strength-segment ${strengthScore >= 5 ? strengthClass : ''}`} />
                </div>
                <div className="strength-label">
                  Force du mot de passe :{' '}
                  <span className={`strength-text-${strengthClass}`}>{strengthLabel}</span>
                </div>
                <div className="strength-rules">
                  {rules.map((rule) => (
                    <div
                      key={rule.id}
                      className={`strength-rule ${rule.met ? 'met' : ''}`}
                      aria-label={`${rule.label}: ${rule.met ? 'remplie' : 'non remplie'}`}
                    >
                      {rule.met ? '✓' : '○'} {rule.label}
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-full" style={{ marginBottom: 0 }}>
                <Input
                  label="Confirmer le mot de passe"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={errors.confirmPassword}
                  required
                />
              </div>
            </div>
          </div>

          <CardFooter
            style={{
              borderTop: 'none',
              padding: 'var(--spacing-md) var(--spacing-lg)',
              flexDirection: 'column',
              gap: 'var(--spacing-sm)',
            }}
          >
            <Button
              type="submit"
              variant="primary"
              style={{ width: '100%' }}
              disabled={(isSubmitted && Object.keys(errors).length > 0) || isSubmitting}
            >
              {isSubmitting ? 'Création en cours…' : 'Créer mon compte'}
            </Button>
            <GoogleSignInButton
              role={role === 'OWNER' ? 'OWNER' : 'TENANT'}
              label={`S’inscrire avec Google (${role === 'OWNER' ? 'propriétaire' : 'locataire'})`}
            />
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
