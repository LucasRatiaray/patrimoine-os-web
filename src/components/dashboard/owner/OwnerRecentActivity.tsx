import type { ActivityItem, ActivityType } from '../../../types/dashboard';
import { Icon, type IconName } from '../../ui/Icon';

interface OwnerRecentActivityProps {
  items: ActivityItem[];
}

const ACTIVITY: Record<ActivityType, { icon: IconName; label: string; tone: string }> = {
  payment: { icon: 'euro', label: 'Paiement', tone: 'ok' },
  lease: { icon: 'doc', label: 'Bail', tone: 'brand' },
  incident: { icon: 'wrench', label: 'Incident', tone: 'warn' },
  document: { icon: 'folder', label: 'Document', tone: 'info' },
};

export function relativeTime(iso: string, now = Date.now()): string {
  const diffMins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (diffMins < 1) return 'à l’instant';
  if (diffMins < 60) return `il y a ${diffMins} min`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'hier';
  return `il y a ${diffDays} jours`;
}

const eur = (amount: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);

/** Derniers événements du patrimoine : paiements, baux, incidents, documents. */
export default function OwnerRecentActivity({ items }: OwnerRecentActivityProps) {
  return (
    <section className="od-card od-panel" aria-labelledby="od-activity-title">
      <div className="od-panel-head">
        <div>
          <h3 id="od-activity-title">Activité récente</h3>
          <p>Paiements, baux, incidents et documents</p>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="od-empty od-panel-body">Aucune activité récente.</p>
      ) : (
        <ul className="od-activity">
          {items.map((item) => {
            const kind = ACTIVITY[item.type];
            return (
              <li key={item.id}>
                <span className={`od-activity-icon is-${kind.tone}`}>
                  <Icon name={kind.icon} size={16} />
                </span>
                <div className="od-activity-text">
                  <span className="sr-only">{kind.label} : </span>
                  <span>{item.description}</span>
                  <time
                    dateTime={item.timestamp}
                    title={new Date(item.timestamp).toLocaleString('fr-FR')}
                  >
                    {relativeTime(item.timestamp)}
                  </time>
                </div>
                {item.amount != null && (
                  <span className="od-activity-amount num">+{eur(item.amount)}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
