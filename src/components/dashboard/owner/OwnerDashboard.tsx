import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchOwnerSummary, remindOverdueRent } from '../../../services/dashboardService';
import { fetchRents } from '../../../services/rentService';
import { getApiErrorMessage } from '../../../services/apiError';
import type { OwnerSummary, RentAlert } from '../../../types/dashboard';
import type { RentPayment } from '../../../types/rent';
import type { User } from '../../../types/api';
import { Icon } from '../../ui/Icon';
import OwnerPropertiesWidget from './OwnerPropertiesWidget';
import OwnerRecentActivity from './OwnerRecentActivity';
import RentCollectionChart from './RentCollectionChart';
import { monthlySeries } from './rentSeries';
import './OwnerDashboard.css';

type DashboardTarget = 'rents' | 'incidents' | 'properties';

interface OwnerDashboardProps {
  user: User;
  onNavigateToProperties?: (status: 'all' | 'libre' | 'occupé' | 'travaux') => void;
  /** Ouvre une autre page de l'espace propriétaire. */
  onNavigate?: (target: DashboardTarget) => void;
}

const eur = (amount: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);

const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;

function SkeletonCard({ height }: { height: number }) {
  return <div className="od-skeleton" style={{ height }} aria-hidden="true" />;
}

export default function OwnerDashboard({
  user,
  onNavigateToProperties,
  onNavigate,
}: OwnerDashboardProps) {
  const [data, setData] = useState<OwnerSummary | null>(null);
  const [rents, setRents] = useState<RentPayment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reminded, setReminded] = useState<Set<string>>(new Set());
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [remindError, setRemindError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    // Le graphique est un complément : son échec n'empêche pas le reste.
    const [summary, rentList] = await Promise.allSettled([fetchOwnerSummary(), fetchRents()]);
    if (summary.status === 'fulfilled') {
      setData(summary.value);
      setError(null);
    } else {
      setError(getApiErrorMessage(summary.reason, 'Impossible de charger le tableau de bord.'));
    }
    setRents(rentList.status === 'fulfilled' ? rentList.value : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [load]);

  const today = useMemo(() => new Date(), []);
  const months = useMemo(() => (rents ? monthlySeries(rents, today) : null), [rents, today]);
  const thisMonth = months?.[months.length - 1];

  const handleRemind = async (alert: RentAlert) => {
    if (reminded.has(alert.id)) return;
    setRemindingId(alert.id);
    setRemindError(null);
    try {
      await remindOverdueRent(alert.id);
      setReminded((prev) => new Set([...prev, alert.id]));
    } catch (err) {
      setRemindError(getApiErrorMessage(err, `Impossible de relancer ${alert.tenantName}.`));
    } finally {
      setRemindingId(null);
    }
  };

  const hour = today.getHours();
  const greeting = hour < 18 ? 'Bonjour' : 'Bonsoir';
  const dateLabel = today.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const kpis = data?.kpis;
  const attention = kpis ? kpis.overdueCount + kpis.openIncidents : 0;
  const occupancy =
    kpis && kpis.totalProperties > 0
      ? Math.round((kpis.rentedProperties / kpis.totalProperties) * 100)
      : 0;
  const collectedRatio =
    thisMonth && thisMonth.expected > 0
      ? Math.min(100, Math.round((thisMonth.collected / thisMonth.expected) * 100))
      : null;

  return (
    <div className="owner-dashboard">
      <div className="od-head">
        <div>
          <h2 className="od-greeting">
            {greeting} {user.firstName}
          </h2>
          <p className="od-date">
            {dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)} · voici l’état de votre
            patrimoine
          </p>
        </div>
        <div className="od-head-actions">
          <button
            type="button"
            className="od-btn od-btn-secondary"
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? 'Actualisation…' : 'Actualiser'}
          </button>
          <button
            type="button"
            className="od-btn od-btn-primary"
            onClick={() => onNavigateToProperties?.('all')}
          >
            <Icon name="plus" size={18} />
            Nouveau bien
          </button>
        </div>
      </div>

      {error && (
        <p className="od-error" role="alert">
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}

      {kpis && attention > 0 && (
        <section className="od-attention" aria-labelledby="od-attention-title">
          <span className="od-attention-icon">
            <Icon name="alert" size={20} />
          </span>
          <div>
            <h3 id="od-attention-title" className="sr-only">
              À traiter en priorité
            </h3>
            <p>
              <strong>
                {attention > 1
                  ? `${attention} points demandent votre attention :`
                  : 'Un point demande votre attention :'}
              </strong>{' '}
              {[
                kpis.overdueCount > 0 && (
                  <a key="rents" href="#od-tasks">
                    {plural(kpis.overdueCount, 'loyer en retard', 'loyers en retard')}
                  </a>
                ),
                kpis.openIncidents > 0 && (
                  <button key="incidents" type="button" onClick={() => onNavigate?.('incidents')}>
                    {plural(kpis.openIncidents, 'incident ouvert', 'incidents ouverts')}
                  </button>
                ),
              ]
                .filter(Boolean)
                .flatMap((node, i) => (i === 0 ? [node] : [' et ', node]))}
              .
            </p>
          </div>
        </section>
      )}

      {loading && !data ? (
        <div className="od-kpis" aria-busy="true" aria-label="Chargement des indicateurs">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} height={150} />
          ))}
        </div>
      ) : kpis ? (
        <section className="od-kpis" aria-label="Indicateurs du mois">
          <button type="button" className="od-card od-kpi" onClick={() => onNavigate?.('rents')}>
            <span className="od-kpi-top">Loyers encaissés ce mois</span>
            <span className="od-kpi-value num">
              {eur(thisMonth?.collected ?? kpis.totalMonthlyRent)}
            </span>
            <span className="od-kpi-sub num">
              {thisMonth && thisMonth.expected > 0 ? (
                <>
                  sur <b>{eur(thisMonth.expected)}</b> attendus
                </>
              ) : (
                'Aucune échéance ce mois-ci'
              )}
            </span>
            {collectedRatio !== null && (
              <span
                className="od-meter"
                role="img"
                aria-label={`${collectedRatio} % des loyers attendus sont encaissés`}
              >
                <span style={{ width: `${collectedRatio}%` }} />
              </span>
            )}
          </button>

          <button
            type="button"
            className="od-card od-kpi"
            onClick={() => onNavigateToProperties?.('libre')}
          >
            <span className="od-kpi-top">Taux d’occupation</span>
            <span className="od-kpi-value num">{occupancy} %</span>
            <span className="od-kpi-sub">
              <b>{plural(kpis.rentedProperties, 'bien loué', 'biens loués')}</b> sur{' '}
              {kpis.totalProperties}
            </span>
            <span
              className="od-meter"
              role="img"
              aria-label={`${occupancy} % des biens sont loués`}
            >
              <span style={{ width: `${occupancy}%` }} />
            </span>
          </button>

          <button type="button" className="od-card od-kpi" onClick={() => onNavigate?.('rents')}>
            <span className="od-kpi-top">
              Impayés
              {kpis.overdueCount > 0 ? (
                <span className="od-badge od-badge-bad">
                  <Icon name="alert" size={13} />
                  {plural(kpis.overdueCount, 'retard')}
                </span>
              ) : (
                <span className="od-badge od-badge-ok">
                  <Icon name="check" size={13} />À jour
                </span>
              )}
            </span>
            <span className="od-kpi-value num">{eur(kpis.overdueAmount)}</span>
            <span className="od-kpi-link">
              Voir les loyers <Icon name="arrowRight" size={16} />
            </span>
          </button>

          <button
            type="button"
            className="od-card od-kpi"
            onClick={() => onNavigate?.('incidents')}
          >
            <span className="od-kpi-top">
              Incidents ouverts
              {kpis.openIncidents > 0 && (
                <span className="od-badge od-badge-warn">
                  <Icon name="clock" size={13} />À suivre
                </span>
              )}
            </span>
            <span className="od-kpi-value num">{kpis.openIncidents}</span>
            <span className="od-kpi-link">
              Voir les incidents <Icon name="arrowRight" size={16} />
            </span>
          </button>
        </section>
      ) : null}

      <div className="od-grid">
        <section className="od-card od-panel" aria-labelledby="od-chart-title">
          <div className="od-panel-head">
            <div>
              <h3 id="od-chart-title">Loyers encaissés par mois</h3>
              <p>12 derniers mois, charges comprises, comparés au montant attendu</p>
            </div>
          </div>
          <div className="od-panel-body">
            {months ? (
              <RentCollectionChart months={months} labelledBy="od-chart-title" />
            ) : loading ? (
              <SkeletonCard height={260} />
            ) : (
              <p className="od-empty">L’historique des loyers n’a pas pu être chargé.</p>
            )}
          </div>
        </section>

        <section className="od-card od-panel" id="od-tasks" aria-labelledby="od-tasks-title">
          <div className="od-panel-head">
            <div>
              <h3 id="od-tasks-title">À traiter</h3>
              <p>Loyers en retard, du plus ancien au plus récent</p>
            </div>
          </div>
          {remindError && (
            <p className="od-inline-error" role="alert">
              {remindError}
            </p>
          )}
          {loading && !data ? (
            <div className="od-panel-body">
              <SkeletonCard height={200} />
            </div>
          ) : data && data.alerts.length === 0 && kpis?.openIncidents === 0 ? (
            <div className="od-all-good" role="status">
              <span>
                <Icon name="check" size={22} />
              </span>
              <p>Rien à traiter : tous les loyers sont à jour et aucun incident n’est ouvert.</p>
            </div>
          ) : (
            <ul className="od-tasks">
              {[...(data?.alerts ?? [])]
                .sort((a, b) => b.daysOverdue - a.daysOverdue)
                .slice(0, 5)
                .map((alert) => {
                  const done = reminded.has(alert.id);
                  return (
                    <li key={alert.id} className="od-task">
                      <span
                        className={`od-task-icon ${alert.severity === 'high' ? 'is-bad' : 'is-warn'}`}
                      >
                        <Icon name="euro" size={18} />
                      </span>
                      <div className="od-task-text">
                        <strong>{alert.tenantName}</strong>
                        <span>
                          {eur(alert.amount)} · {plural(alert.daysOverdue, 'jour')} de retard
                        </span>
                        <span className="od-task-place">{alert.propertyAddress}</span>
                      </div>
                      <button
                        type="button"
                        className={`od-btn od-btn-secondary od-btn-sm ${done ? 'is-done' : ''}`}
                        onClick={() => void handleRemind(alert)}
                        disabled={remindingId === alert.id || done}
                        aria-label={
                          done
                            ? `Relance envoyée à ${alert.tenantName}`
                            : `Relancer ${alert.tenantName}`
                        }
                      >
                        {done ? (
                          <>
                            <Icon name="check" size={16} />
                            Relancé
                          </>
                        ) : remindingId === alert.id ? (
                          'Envoi…'
                        ) : (
                          'Relancer'
                        )}
                      </button>
                    </li>
                  );
                })}
              {kpis && kpis.openIncidents > 0 && (
                <li className="od-task">
                  <span className="od-task-icon is-warn">
                    <Icon name="wrench" size={18} />
                  </span>
                  <div className="od-task-text">
                    <strong>
                      {plural(kpis.openIncidents, 'incident ouvert', 'incidents ouverts')}
                    </strong>
                    <span>Signalés par vos locataires, en attente de résolution</span>
                  </div>
                  <button
                    type="button"
                    className="od-btn od-btn-secondary od-btn-sm"
                    onClick={() => onNavigate?.('incidents')}
                    aria-label="Voir les incidents"
                  >
                    Voir
                  </button>
                </li>
              )}
            </ul>
          )}
        </section>
      </div>

      <div className="od-grid od-grid-even">
        {data ? (
          <OwnerPropertiesWidget
            summary={data.propertySummary}
            topProperties={data.topProperties}
            onViewAll={() => onNavigateToProperties?.('all')}
          />
        ) : (
          loading && <SkeletonCard height={320} />
        )}
        {data ? (
          <OwnerRecentActivity items={data.recentActivity} />
        ) : (
          loading && <SkeletonCard height={320} />
        )}
      </div>
    </div>
  );
}
