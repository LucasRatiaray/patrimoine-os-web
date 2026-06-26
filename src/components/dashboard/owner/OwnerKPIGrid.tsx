import type { OwnerKpis } from '../../../types/dashboard';

interface KpiCardProps {
  icon: string;
  title: string;
  value: string;
  sub: string;
  color: string;
  bg: string;
  trend?: 'up' | 'down' | 'stable' | 'warning';
  onClick?: () => void;
  id: string;
}

function KpiCard({ icon, title, value, sub, color, bg, trend, onClick, id }: KpiCardProps) {
  const trendIcon = trend === 'up' ? '↑' : trend === 'down' ? '↓' : trend === 'warning' ? '⚠' : '—';
  const trendColor =
    trend === 'up'
      ? 'var(--color-success)'
      : trend === 'down'
        ? 'var(--color-danger)'
        : trend === 'warning'
          ? 'var(--color-warning)'
          : 'var(--color-text-muted)';

  return (
    <button
      id={id}
      className="kpi-card"
      onClick={onClick}
      aria-label={`${title} : ${value}. ${sub}`}
    >
      <div className="kpi-card-body">
        <div>
          <span className="kpi-label">{title}</span>
          <div className="kpi-value">{value}</div>
          <span className="kpi-sub" style={{ color }}>
            {trend && (
              <span style={{ color: trendColor, marginRight: '4px', fontWeight: 700 }}>
                {trendIcon}
              </span>
            )}
            {sub}
          </span>
        </div>
        <div className="kpi-icon-wrapper" style={{ backgroundColor: bg }}>
          <span className="kpi-icon" aria-hidden="true">
            {icon}
          </span>
        </div>
      </div>
    </button>
  );
}

interface OwnerKPIGridProps {
  kpis: OwnerKpis;
  onAlertClick: () => void;
  onRentClick: () => void;
  onOccupancyClick: () => void;
  onIncidentClick: () => void;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function OwnerKPIGrid({
  kpis,
  onAlertClick,
  onRentClick,
  onOccupancyClick,
  onIncidentClick,
}: OwnerKPIGridProps) {
  return (
    <div className="kpi-grid" role="region" aria-label="Indicateurs clés">
      <KpiCard
        id="kpi-occupancy"
        icon="🏘️"
        title="Taux d'occupation"
        value={`${kpis.occupancyRate.toFixed(1)}%`}
        sub={`${kpis.rentedProperties} / ${kpis.totalProperties} biens loués`}
        color="var(--color-success)"
        bg="var(--color-success-bg)"
        trend={kpis.occupancyRate >= 80 ? 'up' : 'warning'}
        onClick={onOccupancyClick}
      />
      <KpiCard
        id="kpi-rent"
        icon="💰"
        title="Loyers du mois"
        value={formatCurrency(kpis.totalMonthlyRent)}
        sub="Encaissements ce mois"
        color="var(--color-info)"
        bg="var(--color-info-bg)"
        trend="stable"
        onClick={onRentClick}
      />
      <KpiCard
        id="kpi-overdue"
        icon="⚠️"
        title="Loyers en retard"
        value={formatCurrency(kpis.overdueAmount)}
        sub={`${kpis.overdueCount} locataire${kpis.overdueCount > 1 ? 's' : ''} concerné${kpis.overdueCount > 1 ? 's' : ''}`}
        color="var(--color-danger)"
        bg="var(--color-danger-bg)"
        trend={kpis.overdueCount > 0 ? 'warning' : 'stable'}
        onClick={onAlertClick}
      />
      <KpiCard
        id="kpi-incidents"
        icon="🔧"
        title="Incidents ouverts"
        value={String(kpis.openIncidents)}
        sub={
          kpis.openIncidents === 0
            ? 'Aucun incident en cours'
            : `${kpis.openIncidents} ticket${kpis.openIncidents > 1 ? 's' : ''} actif${kpis.openIncidents > 1 ? 's' : ''}`
        }
        color={kpis.openIncidents > 0 ? 'var(--color-warning)' : 'var(--color-success)'}
        bg={kpis.openIncidents > 0 ? 'var(--color-warning-bg)' : 'var(--color-success-bg)'}
        trend={kpis.openIncidents > 0 ? 'warning' : 'stable'}
        onClick={onIncidentClick}
      />
    </div>
  );
}
