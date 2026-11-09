import { useState } from 'react';
import { Icon } from '../ui/Icon';
import { apiClient } from '../../services/apiClient';
import { getApiErrorMessage } from '../../services/apiError';
import { useAuthStore } from '../../store/authStore';
import { Card, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import '../auth/MagicLinkPage.css';

interface DeleteAccountPageProps {
  onNavigateToLogin: () => void;
}

type Status = 'confirm' | 'deleting' | 'done' | 'error';

/**
 * Confirmation de suppression depuis le lien reçu par e-mail. Rien n'est
 * supprimé à l'ouverture de la page (un antivirus ou un aperçu de messagerie
 * peut ouvrir le lien) : il faut cliquer sur le bouton.
 */
export default function DeleteAccountPage({ onNavigateToLogin }: DeleteAccountPageProps) {
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token'));
  const [status, setStatus] = useState<Status>(token ? 'confirm' : 'error');
  const [error, setError] = useState(
    token ? '' : 'Lien incomplet : ouvrez le lien reçu par e-mail tel quel.',
  );

  const confirm = async () => {
    if (!token) return;
    setStatus('deleting');
    try {
      await apiClient.post('/auth/delete-account/confirm', { token });
      useAuthStore.getState().logout();
      window.history.replaceState(null, '', '/delete-account');
      setStatus('done');
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Ce lien de suppression est invalide, a expiré ou a déjà été utilisé.',
        ),
      );
      setStatus('error');
    }
  };

  return (
    <div className="magic-link-container">
      <Card className="magic-link-card">
        <div className="magic-link-card-body">
          <div className="magic-link-status-container">
            {status === 'done' ? (
              <>
                <span className="magic-link-status-icon is-success" aria-hidden="true">
                  <Icon name="check" size={28} />
                </span>
                <h1 className="magic-link-title">Compte supprimé</h1>
                <p className="magic-link-subtitle" role="status">
                  Votre compte et les données qui y étaient rattachées ont été définitivement
                  effacés, conformément à l’Article 17 du RGPD.
                </p>
              </>
            ) : status === 'error' ? (
              <>
                <span className="magic-link-status-icon is-error" aria-hidden="true">
                  <Icon name="alert" size={28} />
                </span>
                <h1 className="magic-link-title">Suppression impossible</h1>
                <p className="magic-link-subtitle" role="alert">
                  {error} Vous pouvez demander un nouveau lien depuis « Mes données personnelles ».
                </p>
              </>
            ) : (
              <>
                <span className="magic-link-status-icon" aria-hidden="true">
                  <Icon name="trash" size={28} />
                </span>
                <h1 className="magic-link-title">Supprimer définitivement votre compte ?</h1>
                <p className="magic-link-subtitle">
                  Votre compte, vos données personnelles et les fichiers que vous avez déposés
                  seront effacés. Cette action est irréversible.
                </p>
                <Button
                  type="button"
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--color-danger, #ef4444)',
                    color: 'var(--color-on-danger)',
                    border: 'none',
                  }}
                  disabled={status === 'deleting'}
                  onClick={() => void confirm()}
                >
                  {status === 'deleting'
                    ? 'Suppression en cours...'
                    : 'Confirmer la suppression définitive'}
                </Button>
              </>
            )}
          </div>
        </div>
        <CardFooter
          style={{
            borderTop: '1px solid var(--color-border)',
            padding: 'var(--spacing-lg)',
            flexDirection: 'column',
          }}
        >
          <Button
            type="button"
            variant="outline"
            style={{ width: '100%' }}
            onClick={onNavigateToLogin}
          >
            {status === 'confirm' ? 'Annuler et revenir' : 'Retour à la page de connexion'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
