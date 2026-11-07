import { useState } from 'react';
import type { RentAlert } from '../../../types/dashboard';
import { remindOverdueRent } from '../../../services/dashboardService';
import { getApiErrorMessage } from '../../../services/apiError';

interface OwnerAlertsPanelProps {
  alerts: RentAlert[];
}

const SEVERITY_LABEL: Record<RentAlert['severity'], string> = {
  high: 'Critique',
  medium: 'Modérée',
};

const SEVERITY_COLOR: Record<RentAlert['severity'], string> = {
  high: 'var(--color-danger)',
  medium: 'var(--color-warning)',
};

const SEVERITY_BG: Record<RentAlert['severity'], string> = {
  high: 'var(--color-danger-bg)',
  medium: 'var(--color-warning-bg)',
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function OwnerAlertsPanel({ alerts }: OwnerAlertsPanelProps) {
  const [remindedIds, setRemindedIds] = useState<Set<string>>(new Set());
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [remindError, setRemindError] = useState<string | null>(null);

  const handleRemind = async (alert: RentAlert) => {
    if (remindedIds.has(alert.id)) return;
    setLoadingId(alert.id);
    setRemindError(null);
    try {
      await remindOverdueRent(alert.id);
      setRemindedIds((prev) => new Set([...prev, alert.id]));
    } catch (err) {
      setRemindError(getApiErrorMessage(err, `Impossible de relancer ${alert.tenantName}.`));
    } finally {
      setLoadingId(null);
    }
  };

  if (alerts.length === 0) {
    return (
      <div className="alerts-panel alerts-panel--empty" role="status">
        <span aria-hidden="true">✅</span>
        <p>Aucun loyer en retard. Tout est à jour !</p>
      </div>
    );
  }

  return (
    <div className="alerts-panel" id="section-alerts" role="region" aria-label="Loyers en retard">
      <div className="section-header">
        <h2 className="section-title">
          Loyers en retard
          <span className="section-badge section-badge--danger">{alerts.length}</span>
        </h2>
      </div>

      {remindError && (
        <p className="alerts-error" role="alert">
          {remindError}
        </p>
      )}

      <ul className="alerts-list" aria-label="Liste des loyers en retard">
        {alerts.map((alert) => (
          <li key={alert.id} className="alert-item">
            <div className="alert-item-left">
              <div className="alert-item-header">
                <span className="alert-tenant">{alert.tenantName}</span>
                <span
                  className="alert-severity-badge"
                  style={{
                    color: SEVERITY_COLOR[alert.severity],
                    backgroundColor: SEVERITY_BG[alert.severity],
                    border: `1px solid ${SEVERITY_COLOR[alert.severity]}`,
                  }}
                  aria-label={`Priorité ${SEVERITY_LABEL[alert.severity]}`}
                >
                  {SEVERITY_LABEL[alert.severity]}
                </span>
              </div>
              <span className="alert-address">{alert.propertyAddress}</span>
              <div className="alert-meta">
                <span className="alert-amount">{formatCurrency(alert.amount)}</span>
                <span className="alert-overdue">
                  · en retard depuis{' '}
                  <strong style={{ color: SEVERITY_COLOR[alert.severity] }}>
                    {alert.daysOverdue} jour{alert.daysOverdue > 1 ? 's' : ''}
                  </strong>
                </span>
              </div>
            </div>

            <button
              className={`alert-remind-btn ${remindedIds.has(alert.id) ? 'alert-remind-btn--done' : ''}`}
              onClick={() => handleRemind(alert)}
              disabled={loadingId === alert.id || remindedIds.has(alert.id)}
              aria-label={
                remindedIds.has(alert.id)
                  ? `Relance envoyée à ${alert.tenantName}`
                  : `Relancer ${alert.tenantName}`
              }
            >
              {loadingId === alert.id ? '…' : remindedIds.has(alert.id) ? '✓ Relancé' : 'Relancer'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
