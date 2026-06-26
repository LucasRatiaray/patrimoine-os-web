import type { ActivityItem, ActivityType } from '../../../types/dashboard';

interface OwnerRecentActivityProps {
  items: ActivityItem[];
}

const ACTIVITY_ICON: Record<ActivityType, string> = {
  payment: '💳',
  lease: '📝',
  incident: '🔧',
  document: '📄',
};

const ACTIVITY_COLOR: Record<ActivityType, string> = {
  payment: 'var(--color-success)',
  lease: 'var(--color-brand)',
  incident: 'var(--color-warning)',
  document: 'var(--color-info)',
};

const ACTIVITY_BG: Record<ActivityType, string> = {
  payment: 'var(--color-success-bg)',
  lease: 'var(--color-brand-bg)',
  incident: 'var(--color-warning-bg)',
  document: 'var(--color-info-bg)',
};

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 60) return `il y a ${diffMins} min`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `il y a ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'hier';
  return `il y a ${diffDays} jours`;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function OwnerRecentActivity({ items }: OwnerRecentActivityProps) {
  return (
    <div
      className="activity-panel"
      id="section-activity"
      role="region"
      aria-label="Activité récente"
    >
      <div className="section-header">
        <h2 className="section-title">Activité récente</h2>
      </div>

      {items.length === 0 ? (
        <p className="activity-empty">Aucune activité récente.</p>
      ) : (
        <ul className="activity-list">
          {items.map((item) => (
            <li key={item.id} className="activity-item">
              {/* Icon dot */}
              <div
                className="activity-dot"
                style={{
                  backgroundColor: ACTIVITY_BG[item.type],
                  border: `2px solid ${ACTIVITY_COLOR[item.type]}`,
                }}
                aria-hidden="true"
              >
                <span style={{ fontSize: '14px' }}>{ACTIVITY_ICON[item.type]}</span>
              </div>

              {/* Connector line (CSS pseudo) */}
              <div className="activity-connector" aria-hidden="true" />

              {/* Content */}
              <div className="activity-content">
                <span className="activity-desc">{item.description}</span>
                <div className="activity-meta">
                  <time
                    className="activity-time"
                    dateTime={item.timestamp}
                    title={new Date(item.timestamp).toLocaleString('fr-FR')}
                  >
                    {relativeTime(item.timestamp)}
                  </time>
                  {item.amount != null && (
                    <span
                      className="activity-amount"
                      style={{ color: 'var(--color-success)' }}
                      aria-label={`Montant : ${formatCurrency(item.amount)}`}
                    >
                      +{formatCurrency(item.amount)}
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
