import { useEffect, useState } from 'react';
import type { PropertyHistoryEvent } from '../../types/property';
import { getApiErrorMessage } from '../../services/apiError';
import { fetchPropertyHistory } from '../../services/propertyService';
import { Icon, type IconName } from '../ui/Icon';

const EVENT_ICON: Record<PropertyHistoryEvent['type'], IconName> = {
  tenant: 'users',
  repair: 'wrench',
  incident: 'alert',
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: PropertyHistoryEvent[] };

/** Baux, travaux et incidents du bien, relus à chaque ouverture de l'onglet. */
export function PropertyHistory({ propertyId }: { propertyId: string }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    setState({ status: 'loading' });
    fetchPropertyHistory(propertyId)
      .then((events) => {
        if (!ignore) setState({ status: 'ready', events });
      })
      .catch((err: unknown) => {
        if (ignore) return;
        setState({
          status: 'error',
          message: getApiErrorMessage(err, 'L’historique n’a pas pu être chargé.'),
        });
      });
    return () => {
      ignore = true;
    };
  }, [propertyId, attempt]);

  if (state.status === 'loading') {
    return (
      <div className="tab-pane-content">
        <p role="status">Chargement de l’historique…</p>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="tab-pane-content">
        <p className="file-upload-error" role="alert">
          <Icon name="alert" size={16} />
          {state.message}
        </p>
        <button
          type="button"
          className="ui-btn ui-btn-secondary"
          onClick={() => setAttempt((n) => n + 1)}
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (state.events.length === 0) {
    return (
      <div className="tab-pane-content tab-pane-empty animate-fade-in-tab">
        <span className="empty-pane-icon">⏳</span>
        <h3>Aucun historique enregistré</h3>
        <p>Les baux, les travaux et les incidents du bien s’afficheront ici.</p>
      </div>
    );
  }

  return (
    <div className="tab-pane-content pane-history animate-fade-in-tab">
      <div className="timeline-container">
        <div className="timeline-axis" aria-hidden="true" />
        <ul className="timeline-list">
          {state.events.map((event) => (
            <li key={event.id} className="timeline-item">
              <div className={`timeline-badge badge--${event.type}`} aria-hidden="true">
                <Icon name={EVENT_ICON[event.type]} size={16} />
              </div>
              <div className="timeline-panel">
                <div className="timeline-header">
                  <h4 className="timeline-title">{event.title}</h4>
                  <span className="timeline-date">{formatDate(event.date)}</span>
                </div>
                <p className="timeline-body">{event.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
