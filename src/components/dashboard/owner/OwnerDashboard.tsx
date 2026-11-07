import { useState, useEffect, useRef } from 'react';
import { fetchOwnerSummary } from '../../../services/dashboardService';
import { getApiErrorMessage } from '../../../services/apiError';
import type { OwnerSummary } from '../../../types/dashboard';
import type { User } from '../../../types/api';
import OwnerKPIGrid from './OwnerKPIGrid';
import OwnerAlertsPanel from './OwnerAlertsPanel';
import OwnerPropertiesWidget from './OwnerPropertiesWidget';
import OwnerRecentActivity from './OwnerRecentActivity';
import './OwnerDashboard.css';

interface OwnerDashboardProps {
  user: User;
  onNavigateToProperties?: (status: 'all' | 'libre' | 'occupé' | 'travaux') => void;
}

// ── Skeleton loader ───────────────────────────────────────────────────
function SkeletonCard({ height = 120 }: { height?: number }) {
  return (
    <div className="skeleton-card" style={{ height }} aria-hidden="true">
      <div className="skeleton-line skeleton-line--short" />
      <div className="skeleton-line skeleton-line--long" />
      <div className="skeleton-line skeleton-line--medium" />
    </div>
  );
}

export default function OwnerDashboard({ user, onNavigateToProperties }: OwnerDashboardProps) {
  const [data, setData] = useState<OwnerSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const alertsRef = useRef<HTMLDivElement>(null);
  const propertiesRef = useRef<HTMLDivElement>(null);
  const activityRef = useRef<HTMLDivElement>(null);

  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const summary = await fetchOwnerSummary();
      setData(summary);
      setError(null);
      setLastRefreshed(new Date());
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger le tableau de bord.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Auto-refresh every 5 minutes
    const interval = setInterval(loadData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const now = new Date();
  const greeting =
    now.getHours() < 12 ? 'Bonjour' : now.getHours() < 18 ? 'Bon après-midi' : 'Bonsoir';

  return (
    <div className="owner-dashboard">
      {/* ── Page header ─────────────────────────────────────────── */}
      <div className="dashboard-page-header">
        <div>
          <h1 className="dashboard-greeting">
            {greeting}, {user.firstName} 👋
          </h1>
          <p className="dashboard-subtitle">
            Voici l'état de votre patrimoine au{' '}
            {lastRefreshed.toLocaleDateString('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            .
          </p>
        </div>
        <div className="dashboard-header-actions">
          <button
            className="header-btn header-btn--primary"
            onClick={loadData}
            disabled={loading}
            aria-label="Actualiser les données"
          >
            {loading ? '↻ Actualisation…' : '↻ Actualiser'}
          </button>
          <button
            className="header-btn header-btn--outline"
            onClick={() => onNavigateToProperties?.('all')}
          >
            + Nouveau bien
          </button>
        </div>
      </div>

      {error && (
        <p className="dashboard-error" role="alert">
          {error}
        </p>
      )}

      {/* ── KPI Grid ────────────────────────────────────────────── */}
      {loading && !data ? (
        <div className="kpi-skeleton-row" aria-busy="true" aria-label="Chargement des indicateurs">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} height={130} />
          ))}
        </div>
      ) : data ? (
        <OwnerKPIGrid
          kpis={data.kpis}
          onAlertClick={() => scrollTo(alertsRef)}
          onRentClick={() => onNavigateToProperties?.('occupé')}
          onOccupancyClick={() => onNavigateToProperties?.('libre')}
          onIncidentClick={() => scrollTo(activityRef)}
        />
      ) : null}

      {/* ── Main content grid ────────────────────────────────────── */}
      <div className="owner-content-grid">
        {/* Left column: Alerts + Activity */}
        <div className="owner-col-main">
          {/* Alerts */}
          <div ref={alertsRef}>
            {loading && !data ? (
              <SkeletonCard height={200} />
            ) : data ? (
              <OwnerAlertsPanel alerts={data.alerts} />
            ) : null}
          </div>

          {/* Activity */}
          <div ref={activityRef}>
            {loading && !data ? (
              <SkeletonCard height={260} />
            ) : data ? (
              <OwnerRecentActivity items={data.recentActivity} />
            ) : null}
          </div>
        </div>

        {/* Right column: Properties */}
        <div className="owner-col-side" ref={propertiesRef}>
          {loading && !data ? (
            <SkeletonCard height={420} />
          ) : data ? (
            <OwnerPropertiesWidget
              summary={data.propertySummary}
              topProperties={data.topProperties}
              onViewAll={() => onNavigateToProperties?.('all')}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
