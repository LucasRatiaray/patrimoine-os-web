import { useEffect, useState } from 'react';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { apiClient } from '../../services/apiClient';
import { getApiErrorMessage } from '../../services/apiError';
import { useAuthStore } from '../../store/authStore';
import type { User } from '../../types/api';

interface RgpdModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
}

export default function RgpdModal({ isOpen, onClose, user }: RgpdModalProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Suppression
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Compte sans mot de passe (créé avec Google) : confirmation par lien e-mail.
  const [hasPassword, setHasPassword] = useState(true);
  const [emailLinkSent, setEmailLinkSent] = useState(false);
  const [isSendingLink, setIsSendingLink] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    apiClient
      .get<{ hasPassword?: boolean }>('/auth/me')
      .then((response) => {
        if (!cancelled) setHasPassword(response.data.hasPassword !== false);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const handleSendDeletionLink = async () => {
    setIsSendingLink(true);
    setDeleteError(null);
    try {
      await apiClient.post('/auth/me/delete-account/request-email');
      setEmailLinkSent(true);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, 'Impossible d’envoyer le lien. Réessayez plus tard.'));
    } finally {
      setIsSendingLink(false);
    }
  };

  const handleExportData = async () => {
    setIsExporting(true);
    setExportSuccess(false);
    setExportError(null);
    try {
      const response = await apiClient.get('/auth/me/export');
      const dataStr = JSON.stringify(response.data, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `patrimoine_os_donnees_${user.id.slice(0, 8)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportSuccess(true);
    } catch (err) {
      // Pas d'export de secours fabriqué localement : il ne contiendrait pas
      // les données détenues par le serveur et laisserait croire le contraire.
      setExportError(
        getApiErrorMessage(err, 'L’export a échoué. Veuillez réessayer dans quelques instants.'),
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletePassword) return;

    setIsDeleting(true);
    setDeleteError(null);
    try {
      await apiClient.post('/auth/me/delete-account', {
        password: deletePassword,
      });
      useAuthStore.getState().logout();
      onClose();
      window.location.href = '/login';
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { data?: { message?: string | string[]; code?: string } };
      };
      if (axiosErr.response?.data?.code === 'PASSWORD_NOT_SET') {
        setHasPassword(false);
      }
      const msg =
        axiosErr.response?.data?.message ||
        'Erreur lors de la suppression du compte. Veuillez vérifier votre mot de passe.';
      setDeleteError(Array.isArray(msg) ? msg.join(' ') : msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Vos Données Personnelles & Droits RGPD"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <Button variant="outline" onClick={onClose}>
            Fermer
          </Button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <p
          style={{
            fontSize: 'var(--font-size-sm, 14px)',
            color: 'var(--color-text-secondary, #475569)',
            margin: 0,
          }}
        >
          Conformément au Règlement Général sur la Protection des Données (RGPD - Règlement UE
          2016/679), vous disposez du plein contrôle sur les données rattachées à votre compte{' '}
          <strong>{user.email}</strong>.
        </p>

        {/* Section 1: Portabilité */}
        <div
          style={{
            border: '1px solid var(--color-border, #e2e8f0)',
            borderRadius: 'var(--radius-lg, 12px)',
            padding: '16px',
            backgroundColor: 'var(--color-bg-page, #f8fafc)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '20px' }} aria-hidden="true">
              <Icon name="download" size={20} />
            </span>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
              Droit à la portabilité (Article 20 du RGPD)
            </h3>
          </div>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--color-text-muted, #64748b)',
              margin: '0 0 12px 0',
            }}
          >
            Téléchargez l’intégralité de vos informations dans un fichier JSON lisible par machine :
            profil et sécurité du compte, biens, fiches locataires, baux, loyers et relances,
            incidents, candidatures et messages. Les photos et justificatifs déposés y sont listés
            avec leur lien de téléchargement.
          </p>
          <Button variant="outline" size="sm" onClick={handleExportData} disabled={isExporting}>
            {isExporting ? 'Génération de l’archive...' : 'Télécharger mes données (.json)'}
          </Button>
          {exportSuccess && (
            <div
              style={{
                marginTop: '8px',
                fontSize: '12px',
                color: 'var(--color-success, #059669)',
                fontWeight: 600,
              }}
              role="status"
            >
              <Icon name="check" size={16} /> Fichier téléchargé avec succès !
            </div>
          )}
          {exportError && (
            <div
              style={{
                marginTop: '8px',
                fontSize: '12px',
                color: 'var(--color-danger, #dc2626)',
                fontWeight: 600,
              }}
              role="alert"
            >
              {exportError}
            </div>
          )}
        </div>

        {/* Section 2: Droit à l'oubli */}
        <div
          style={{
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-lg, 12px)',
            padding: '16px',
            backgroundColor: 'rgba(239, 68, 68, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '20px' }} aria-hidden="true">
              <Icon name="alert" size={22} />
            </span>
            <h3
              style={{
                margin: 0,
                fontSize: '15px',
                fontWeight: 700,
                color: 'var(--color-danger, #ef4444)',
              }}
            >
              Droit à l’effacement / Droit à l’oubli (Article 17 du RGPD)
            </h3>
          </div>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--color-text-secondary, #475569)',
              margin: '0 0 12px 0',
            }}
          >
            Vous pouvez demander la suppression irrévocable de votre compte. Toutes vos sessions
            actives seront révoquées et vos données personnelles effacées de nos bases de données,
            ainsi que les photos et justificatifs déposés. Un bailleur conserve toutefois les
            informations de bail qu&apos;il a lui-même enregistrées à votre sujet.
          </p>

          {!showDeleteConfirm ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              style={{
                color: 'var(--color-danger, #ef4444)',
                borderColor: 'rgba(239, 68, 68, 0.5)',
              }}
            >
              <Icon name="trash" size={16} /> Demander la suppression définitive du compte
            </Button>
          ) : (
            <form
              onSubmit={handleDeleteAccount}
              style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              {deleteError && (
                <div
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    color: 'var(--color-danger, #ef4444)',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md, 8px)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                  role="alert"
                >
                  <Icon name="alert" size={16} /> {deleteError}
                </div>
              )}
              {emailLinkSent ? (
                <p style={{ margin: 0, fontSize: '13px' }} role="status">
                  <Icon name="mail" size={16} /> Un lien de confirmation, valable 30 minutes, a été
                  envoyé à <strong>{user.email}</strong>. Votre compte ne sera supprimé qu’après
                  avoir confirmé depuis ce lien.
                </p>
              ) : hasPassword ? (
                <>
                  <Input
                    label="Confirmez avec votre mot de passe"
                    type="password"
                    placeholder="Votre mot de passe actuel"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    className="inline-redirect-btn"
                    style={{ alignSelf: 'flex-start', fontSize: '12px' }}
                    onClick={() => void handleSendDeletionLink()}
                    disabled={isSendingLink}
                  >
                    Confirmer plutôt par un lien envoyé par e-mail
                  </button>
                </>
              ) : (
                <p style={{ margin: 0, fontSize: '13px' }}>
                  Votre compte a été créé avec Google et n’a pas de mot de passe : confirmez la
                  suppression depuis un lien envoyé à <strong>{user.email}</strong>.
                </p>
              )}
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  justifyContent: 'flex-end',
                  marginTop: '6px',
                }}
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeletePassword('');
                    setDeleteError(null);
                    setEmailLinkSent(false);
                  }}
                >
                  {emailLinkSent ? 'Fermer' : 'Annuler'}
                </Button>
                {hasPassword && !emailLinkSent && (
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isDeleting || !deletePassword}
                    style={{
                      backgroundColor: 'var(--color-danger, #ef4444)',
                      color: 'var(--color-on-danger)',
                      border: 'none',
                    }}
                  >
                    {isDeleting
                      ? 'Suppression en cours...'
                      : 'Confirmer la suppression irrévocable'}
                  </Button>
                )}
                {!hasPassword && !emailLinkSent && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSendingLink}
                    onClick={() => void handleSendDeletionLink()}
                    style={{
                      backgroundColor: 'var(--color-danger, #ef4444)',
                      color: 'var(--color-on-danger)',
                      border: 'none',
                    }}
                  >
                    {isSendingLink ? 'Envoi en cours...' : 'Recevoir le lien de confirmation'}
                  </Button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
}
