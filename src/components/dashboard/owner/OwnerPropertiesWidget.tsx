import type { PropertySummary, TopProperty } from '../../../types/dashboard';
import { Icon } from '../../ui/Icon';

interface OwnerPropertiesWidgetProps {
  summary: PropertySummary;
  topProperties: TopProperty[];
  onViewAll: () => void;
}

const eur = (amount: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);

/** Répartition des biens par statut et biens au plus fort loyer. */
export default function OwnerPropertiesWidget({
  summary,
  topProperties,
  onViewAll,
}: OwnerPropertiesWidgetProps) {
  const statuses = [
    { key: 'rented', label: 'Loués', value: summary.rented, tone: 'ok' },
    { key: 'vacant', label: 'Libres', value: summary.vacant, tone: 'info' },
    { key: 'works', label: 'En travaux', value: summary.underWorks, tone: 'warn' },
  ];

  return (
    <section className="od-card od-panel" aria-labelledby="od-properties-title">
      <div className="od-panel-head">
        <div>
          <h3 id="od-properties-title">Mes biens</h3>
          <p>
            {summary.total} bien{summary.total > 1 ? 's' : ''} au total
          </p>
        </div>
        <button type="button" className="od-link-btn" onClick={onViewAll}>
          Tous les biens <Icon name="arrowRight" size={16} />
        </button>
      </div>

      <div className="od-panel-body">
        <dl className="od-status-grid">
          {statuses.map((s) => (
            <div key={s.key} className={`od-status od-status-${s.tone}`}>
              <dt>{s.label}</dt>
              <dd className="num">{s.value}</dd>
            </div>
          ))}
        </dl>

        {topProperties.length > 0 && (
          <>
            <h4 className="od-subtitle">Loyers les plus élevés</h4>
            <ol className="od-top-list">
              {topProperties.map((property, index) => (
                <li key={property.id}>
                  <span className="od-rank" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="od-top-address">{property.address}</span>
                  <span className="od-top-rent num">
                    {eur(property.monthlyRent)}
                    <small> / mois</small>
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}
