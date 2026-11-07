import type { PropertySummary, TopProperty } from '../../../types/dashboard';

interface OwnerPropertiesWidgetProps {
  summary: PropertySummary;
  topProperties: TopProperty[];
  onViewAll: () => void;
}

function ProgressBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div
      className="progress-bar-track"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={`${value} sur ${max}`}
    >
      <div className="progress-bar-fill" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function OwnerPropertiesWidget({
  summary,
  topProperties,
  onViewAll,
}: OwnerPropertiesWidgetProps) {
  const statuses = [
    { label: 'Loués', value: summary.rented, color: 'var(--color-success)' },
    { label: 'Libres', value: summary.vacant, color: 'var(--color-danger)' },
    { label: 'En travaux', value: summary.underWorks, color: 'var(--color-warning)' },
  ];

  return (
    <div
      className="properties-widget"
      id="section-properties"
      role="region"
      aria-label="Vue patrimoine"
    >
      {/* Header */}
      <div className="section-header">
        <h2 className="section-title">
          Mon Patrimoine
          <span className="section-badge">{summary.total} biens</span>
        </h2>
        <button className="section-link-btn" onClick={onViewAll} aria-label="Voir tous mes biens">
          Voir tout →
        </button>
      </div>

      {/* Occupation breakdown */}
      <div className="properties-breakdown">
        {statuses.map((s) => (
          <div key={s.label} className="breakdown-row">
            <div className="breakdown-label-row">
              <span className="breakdown-label">{s.label}</span>
              <span className="breakdown-count" style={{ color: s.color }}>
                {s.value}
              </span>
            </div>
            <ProgressBar value={s.value} max={summary.total} color={s.color} />
          </div>
        ))}
      </div>

      {/* Top properties */}
      <h3 className="widget-sub-title">Top biens par loyer</h3>
      <ul className="top-properties-list">
        {topProperties.map((prop, idx) => (
          <li key={prop.id} className="top-property-item">
            <div className="top-property-rank" aria-hidden="true">
              {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
            </div>
            <div className="top-property-info">
              <span className="top-property-address">{prop.address}</span>
              <span className="top-property-rate">Occupation : {prop.occupancyRate}%</span>
            </div>
            <span className="top-property-rent">{formatCurrency(prop.monthlyRent)}/mois</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
