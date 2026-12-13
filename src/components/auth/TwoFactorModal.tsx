import React, { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { apiClient } from '../../services/apiClient';
import type { User } from '../../types/api';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface TwoFactorModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  onStatusChange: (enabled: boolean) => void;
}

interface SetupData {
  secret: string;
  otpauthUrl: string;
  qrCodeDataUrl: string;
}

export default function TwoFactorModal({
  isOpen,
  onClose,
  user,
  onStatusChange,
}: TwoFactorModalProps) {
  const [setupData, setSetupData] = useState<SetupData | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && !user.twoFactorEnabled) {
      loadSetupData();
    } else {
      setSetupData(null);
      setCode('');
      setError('');
      setSuccess('');
    }
  }, [isOpen, user.twoFactorEnabled]);

  const loadSetupData = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await apiClient.get<SetupData>('/auth/2fa/setup');
      setSetupData(res.data);
    } catch {
      setError('Impossible de charger les paramètres 2FA. Vérifiez votre connexion.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || code.length !== 6) {
      setError('Veuillez entrer le code à 6 chiffres affiché sur votre application.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await apiClient.post('/auth/2fa/enable', { code });
      setSuccess('La double authentification a été activée avec succès !');
      onStatusChange(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(
        axiosErr.response?.data?.message ||
          'Code d’authentification incorrect. Veuillez vérifier l’heure de votre appareil et réessayer.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || code.length !== 6) {
      setError('Veuillez entrer votre code actuel pour confirmer la désactivation.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await apiClient.post('/auth/2fa/disable', { code });
      setSuccess('La double authentification a été désactivée.');
      onStatusChange(false);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || 'Code d’authentification incorrect.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 'var(--spacing-md)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-xl)',
          width: '100%',
          maxWidth: '480px',
          boxShadow: 'var(--color-shadow-lg)',
          padding: 'var(--spacing-xl)',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 'var(--spacing-md)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
            <span style={{ fontSize: '24px' }}>
              <Icon name="shield" size={16} />
            </span>
            <h2 style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>
              Double Authentification (2FA)
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              color: 'var(--color-text-secondary)',
            }}
          >
            <Icon name="close" size={22} />
          </button>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: 'var(--color-danger-bg)',
              color: 'var(--color-danger)',
              padding: 'var(--spacing-sm) var(--spacing-md)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 'var(--spacing-md)',
              fontSize: 'var(--font-size-sm)',
            }}
          >
            <Icon name="alert" size={16} /> {error}
          </div>
        )}

        {success && (
          <div
            style={{
              backgroundColor: 'var(--color-success-bg)',
              color: 'var(--color-success)',
              padding: 'var(--spacing-sm) var(--spacing-md)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 'var(--spacing-md)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 600,
            }}
          >
            <Icon name="check" size={16} /> {success}
          </div>
        )}

        {user.twoFactorEnabled ? (
          <div>
            <div
              style={{
                backgroundColor: 'var(--color-success-bg)',
                color: 'var(--color-success)',
                padding: 'var(--spacing-md)',
                borderRadius: 'var(--radius-lg)',
                textAlign: 'center',
                marginBottom: 'var(--spacing-lg)',
              }}
            >
              <div style={{ fontSize: '32px', marginBottom: 'var(--spacing-xs)' }}>
                <Icon name="lock" size={16} />
              </div>
              <p style={{ margin: 0, fontWeight: 'bold' }}>2FA actuellement active</p>
              <p style={{ margin: 'var(--spacing-xs) 0 0 0', fontSize: 'var(--font-size-xs)' }}>
                Votre compte est protégé par un code TOTP temporaire (Google Authenticator,
                Microsoft Authenticator).
              </p>
            </div>

            <form onSubmit={handleDisable}>
              <p
                style={{
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--color-text-secondary)',
                  marginBottom: 'var(--spacing-sm)',
                }}
              >
                Pour désactiver la double authentification, entrez votre code Authenticator à 6
                chiffres :
              </p>
              <Input
                label="Code à 6 chiffres"
                type="text"
                placeholder="123456"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
              />

              <div
                style={{
                  display: 'flex',
                  gap: 'var(--spacing-sm)',
                  marginTop: 'var(--spacing-lg)',
                }}
              >
                <Button
                  type="submit"
                  variant="outline"
                  style={{
                    flex: 1,
                    borderColor: 'var(--color-danger)',
                    color: 'var(--color-danger)',
                  }}
                  disabled={isSubmitting || code.length !== 6}
                >
                  {isSubmitting ? 'Désactivation...' : 'Désactiver la 2FA'}
                </Button>
                <Button type="button" variant="ghost" onClick={onClose}>
                  Fermer
                </Button>
              </div>
            </form>
          </div>
        ) : (
          <div>
            <p
              style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-secondary)',
                marginTop: 0,
              }}
            >
              Conformément aux recommandations de sécurité CNIL et aux exigences de la plateforme,
              protégez votre compte avec une application TOTP (Google Authenticator, Microsoft
              Authenticator).
            </p>

            {isLoading ? (
              <div style={{ textAlign: 'center', padding: 'var(--spacing-xl)' }}>
                <p>Génération du QR Code sécurisé...</p>
              </div>
            ) : setupData ? (
              <form onSubmit={handleEnable}>
                <div
                  style={{
                    backgroundColor: 'var(--color-bg-page)',
                    padding: 'var(--spacing-md)',
                    borderRadius: 'var(--radius-lg)',
                    textAlign: 'center',
                    marginBottom: 'var(--spacing-md)',
                  }}
                >
                  <p
                    style={{
                      fontWeight: 600,
                      fontSize: 'var(--font-size-xs)',
                      textTransform: 'uppercase',
                      marginBottom: 'var(--spacing-sm)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    1. Scannez ce QR Code
                  </p>
                  <img
                    src={setupData.qrCodeDataUrl}
                    alt="QR Code TOTP"
                    style={{
                      width: '180px',
                      height: '180px',
                      margin: '0 auto',
                      display: 'block',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'white',
                      padding: '8px',
                    }}
                  />
                  <p
                    style={{
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-text-muted)',
                      marginTop: 'var(--spacing-sm)',
                      marginBottom: 0,
                    }}
                  >
                    Clé manuelle :{' '}
                    <code
                      style={{
                        backgroundColor: 'var(--color-border)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        userSelect: 'all',
                      }}
                    >
                      {setupData.secret}
                    </code>
                  </p>
                </div>

                <div style={{ marginBottom: 'var(--spacing-md)' }}>
                  <p
                    style={{
                      fontWeight: 600,
                      fontSize: 'var(--font-size-xs)',
                      textTransform: 'uppercase',
                      marginBottom: 'var(--spacing-xs)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    2. Confirmez avec le code généré
                  </p>
                  <Input
                    label="Code à 6 chiffres de l'application"
                    type="text"
                    placeholder="123456"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>

                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                  <Button
                    type="submit"
                    variant="primary"
                    style={{ flex: 1 }}
                    disabled={isSubmitting || code.length !== 6}
                  >
                    {isSubmitting ? 'Vérification...' : 'Activer la protection 2FA'}
                  </Button>
                  <Button type="button" variant="ghost" onClick={onClose}>
                    Annuler
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
