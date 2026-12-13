import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { fetchAdminOverview } from '../../services/adminService';
import { getApiErrorMessage } from '../../services/apiError';
import type { AdminOverview, AdminStatusFilter } from '../../types/admin';
import { Icon, type IconName } from '../ui/Icon';
import './Admin.css';

interface AdminDashboardProps {
  /** Ouvre la gestion des comptes, éventuellement filtrée. */
  onOpenUsers?: (status?: AdminStatusFilter) => void;
}

const eur = (amount: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);

const ENVIRONMENT_LABEL: Record<string, string> = {
  development: 'Développement',
  production: 'Production',
  test: 'Test',
};

const num = (value: number) => new Intl.NumberFormat('fr-FR').format(value);

const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${num(count)} ${count > 1 ? pluralForm : singular}`;

const shortMonth = (month: string) =>
  new Date(`${month}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'short' });

export function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  if (days > 0) return `${days} j ${hours} h`;
  if (hours > 0) return `${hours} h ${minutes} min`;
  return `${minutes} min`;
}

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div className="admin-meter-row">
      <div className="admin-meter-label">
        <span>{label}</span>
        <strong className="num">{value} %</strong>
      </div>
      <span className="admin-meter" aria-hidden="true">
        <span style={{ width: `${value}%` }} />
      </span>
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  children,
  tone,
}: {
  icon: IconName;
  label: string;
  value: string;
  children?: ReactNode;
  tone?: 'warn';
}) {
  return (
    <article className={`admin-kpi${tone ? ` admin-kpi-${tone}` : ''}`}>
      <div className="admin-kpi-top">
        <h3>{label}</h3>
        <span className="admin-kpi-icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
      </div>
      <p className="admin-kpi-value num">{value}</p>
      {children && <p className="admin-kpi-sub">{children}</p>}
    </article>
  );
}

export default function AdminDashboard({ onOpenUsers }: AdminDashboardProps) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchAdminOverview());
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger les indicateurs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), 60 * 1000);
    return () => clearInterval(interval);
  }, [load]);

  const users = data?.users;
  const activity = data?.activity;
  const system = data?.system;
  const signups = data?.signups ?? [];
  const signupMax = Math.max(1, ...signups.map((m) => m.owners + m.tenants));
  const signupTotal = signups.reduce((sum, m) => sum + m.owners + m.tenants, 0);

  return (
    <div className="ui-page admin-page">
      <h2 className="sr-only">Vue d’ensemble de la plateforme</h2>
      <div className="ui-page-head">
        <p className="ui-page-intro">
          Vue d’ensemble de la plateforme : comptes, activité locative et état du service.
        </p>
        <div className="ui-page-actions">
          <button
            type="button"
            className="ui-btn ui-btn-secondary"
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? 'Actualisation…' : 'Actualiser'}
          </button>
          <button type="button" className="ui-btn ui-btn-primary" onClick={() => onOpenUsers?.()}>
            <Icon name="users" size={18} />
            Gérer les comptes
          </button>
        </div>
      </div>

      {error && (
        <p className="ui-alert" role="alert">
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}

      {system?.database === 'down' && (
        <p className="ui-alert" role="alert">
          <Icon name="alert" size={18} />
          La base de données ne répond pas : les utilisateurs ne peuvent plus se connecter.
        </p>
      )}

      {users && users.locked > 0 && (
        <div className="ui-alert ui-alert-info admin-notice">
          <Icon name="lock" size={18} />
          <span>
            {users.locked > 1
              ? `${users.locked} comptes sont verrouillés après des échecs de connexion.`
              : 'Un compte est verrouillé après des échecs de connexion.'}
          </span>
          <button
            type="button"
            className="ui-btn ui-btn-ghost ui-btn-sm"
            onClick={() => onOpenUsers?.('locked')}
          >
            Voir
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="admin-kpis" aria-busy="true" aria-label="Chargement des indicateurs">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="ui-skeleton admin-skeleton" aria-hidden="true" />
          ))}
        </div>
      ) : (
        users &&
        activity && (
          <section className="admin-kpis" aria-label="Indicateurs clés">
            <Kpi icon="users" label="Comptes" value={num(users.total)}>
              <b>+{num(users.newLast30Days)}</b> ces 30 derniers jours
            </Kpi>
            <Kpi icon="login" label="Actifs sur 30 jours" value={num(users.activeLast30Days)}>
              soit{' '}
              <b>
                {users.total === 0 ? 0 : Math.round((users.activeLast30Days / users.total) * 100)} %
              </b>{' '}
              des comptes
            </Kpi>
            <Kpi icon="building" label="Biens gérés" value={num(activity.properties)}>
              <b>{num(activity.occupiedProperties)}</b> loués ·{' '}
              <b>{num(activity.vacantProperties)}</b> libres ·{' '}
              <b>{num(activity.propertiesUnderWorks)}</b> en travaux
            </Kpi>
            <Kpi
              icon="euro"
              label="Loyers en retard"
              value={num(activity.overdueRents)}
              tone={activity.overdueRents > 0 ? 'warn' : undefined}
            >
              {activity.overdueRents > 0 ? (
                <>
                  <b>{eur(activity.overdueAmount)}</b> restant dus
                </>
              ) : (
                'Aucun retard sur la plateforme'
              )}
            </Kpi>
          </section>
        )
      )}

      {users && activity && system && (
        <>
          <div className="admin-grid">
            <section className="ui-panel" aria-labelledby="admin-signups-title">
              <div className="ui-panel-head">
                <div>
                  <h3 id="admin-signups-title">Inscriptions</h3>
                  <p>
                    {plural(signupTotal, 'nouveau compte', 'nouveaux comptes')} sur les 6 derniers
                    mois
                  </p>
                </div>
                <ul className="admin-legend" aria-hidden="true">
                  <li>
                    <span className="admin-dot admin-dot-owner" />
                    Propriétaires
                  </li>
                  <li>
                    <span className="admin-dot admin-dot-tenant" />
                    Locataires
                  </li>
                </ul>
              </div>
              <div className="ui-panel-body">
                <div className="admin-bars" aria-hidden="true">
                  {signups.map((m) => (
                    <div key={m.month} className="admin-bar-col">
                      <span className="admin-bar-total num">{m.owners + m.tenants || ''}</span>
                      <div className="admin-bar-track">
                        <span
                          className="admin-bar admin-bar-tenant"
                          style={{ height: `${(m.tenants / signupMax) * 100}%` }}
                        />
                        <span
                          className="admin-bar admin-bar-owner"
                          style={{ height: `${(m.owners / signupMax) * 100}%` }}
                        />
                      </div>
                      <span className="admin-bar-label">{shortMonth(m.month)}</span>
                    </div>
                  ))}
                </div>
                <table className="sr-only">
                  <caption>Inscriptions par mois</caption>
                  <thead>
                    <tr>
                      <th scope="col">Mois</th>
                      <th scope="col">Propriétaires</th>
                      <th scope="col">Locataires</th>
                    </tr>
                  </thead>
                  <tbody>
                    {signups.map((m) => (
                      <tr key={m.month}>
                        <th scope="row">{m.label}</th>
                        <td>{m.owners}</td>
                        <td>{m.tenants}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="ui-panel" aria-labelledby="admin-split-title">
              <div className="ui-panel-head">
                <div>
                  <h3 id="admin-split-title">Répartition des comptes</h3>
                  <p>{plural(users.total, 'compte')} au total</p>
                </div>
              </div>
              <div className="ui-panel-body admin-split">
                {[
                  { label: 'Propriétaires', value: users.owners, tone: 'owner' },
                  { label: 'Locataires', value: users.tenants, tone: 'tenant' },
                  { label: 'Administrateurs', value: users.admins, tone: 'admin' },
                ].map((row) => (
                  <div key={row.label} className="admin-split-row">
                    <div className="admin-meter-label">
                      <span>{row.label}</span>
                      <strong className="num">{num(row.value)}</strong>
                    </div>
                    <span className={`admin-meter admin-meter-${row.tone}`} aria-hidden="true">
                      <span
                        style={{
                          width: `${users.total ? (row.value / users.total) * 100 : 0}%`,
                        }}
                      />
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="admin-grid">
            <section className="ui-panel" aria-labelledby="admin-security-title">
              <div className="ui-panel-head">
                <div>
                  <h3 id="admin-security-title">Sécurité des comptes</h3>
                  <p>Vérification et protection des accès</p>
                </div>
              </div>
              <div className="ui-panel-body admin-split">
                <Meter value={users.verifiedRate} label="E-mail vérifié" />
                <Meter value={users.twoFactorRate} label="Double authentification activée" />
                <ul className="admin-links">
                  <li>
                    <button type="button" onClick={() => onOpenUsers?.('suspended')}>
                      <span>Comptes suspendus</span>
                      <strong className="num">{num(users.suspended)}</strong>
                      <Icon name="arrowRight" size={16} />
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onOpenUsers?.('locked')}>
                      <span>Comptes verrouillés</span>
                      <strong className="num">{num(users.locked)}</strong>
                      <Icon name="arrowRight" size={16} />
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onOpenUsers?.('unverified')}>
                      <span>E-mails non vérifiés</span>
                      <strong className="num">
                        {num(Math.round(users.total * (1 - users.verifiedRate / 100)))}
                      </strong>
                      <Icon name="arrowRight" size={16} />
                    </button>
                  </li>
                </ul>
              </div>
            </section>

            <section className="ui-panel" aria-labelledby="admin-activity-title">
              <div className="ui-panel-head">
                <div>
                  <h3 id="admin-activity-title">Activité locative</h3>
                  <p>Tous propriétaires confondus</p>
                </div>
              </div>
              <div className="ui-panel-body">
                <dl className="admin-facts">
                  <div>
                    <dt>Loyers encaissés ce mois</dt>
                    <dd className="num">{eur(activity.rentsCollectedThisMonth)}</dd>
                  </div>
                  <div>
                    <dt>Baux en cours</dt>
                    <dd className="num">{num(activity.activeLeases)}</dd>
                  </div>
                  <div>
                    <dt>Annonces publiées</dt>
                    <dd className="num">{num(activity.listedProperties)}</dd>
                  </div>
                  <div>
                    <dt>Candidatures en attente</dt>
                    <dd className="num">{num(activity.pendingApplications)}</dd>
                  </div>
                  <div>
                    <dt>Incidents ouverts</dt>
                    <dd className="num">{num(activity.openIncidents)}</dd>
                  </div>
                </dl>
              </div>
            </section>
          </div>

          <section className="ui-panel" aria-labelledby="admin-system-title">
            <div className="ui-panel-head">
              <div>
                <h3 id="admin-system-title">État du service</h3>
                <p>
                  Vérifié à{' '}
                  {new Date(system.checkedAt).toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  , actualisé chaque minute
                </p>
              </div>
              {system.database === 'up' ? (
                <span className="ui-badge ui-badge-ok">
                  <Icon name="check" size={14} />
                  Opérationnel
                </span>
              ) : (
                <span className="ui-badge ui-badge-bad">
                  <Icon name="alert" size={14} />
                  Dégradé
                </span>
              )}
            </div>
            <div className="ui-panel-body">
              <dl className="admin-facts admin-facts-row">
                <div>
                  <dt>Base de données</dt>
                  <dd>
                    {system.database === 'up'
                      ? `En ligne · ${system.databaseLatencyMs ?? '–'} ms`
                      : 'Injoignable'}
                  </dd>
                </div>
                <div>
                  <dt>API démarrée depuis</dt>
                  <dd>{formatUptime(system.uptimeSeconds)}</dd>
                </div>
                <div>
                  <dt>Mémoire utilisée</dt>
                  <dd className="num">{num(system.memoryRssMb)} Mo</dd>
                </div>
                <div>
                  <dt>Environnement</dt>
                  <dd>
                    {ENVIRONMENT_LABEL[system.environment] ?? system.environment} · Node{' '}
                    {system.nodeVersion.replace(/^v/, '')}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
