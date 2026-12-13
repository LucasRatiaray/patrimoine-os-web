import { useState, useEffect } from 'react';
import { Icon } from '../../ui/Icon';
import type { User } from '../../../types/api';
import type { RentPayment, RentReminder, RentStatus } from '../../../types/rent';
import type { Tenant } from '../../../types/tenant';
import type { PortalLease, PortalOverview } from '../../../types/tenantPortal';
import { generateQuittancePDF } from '../../../services/pdfGenerator';
import {
  fetchMyReminders,
  fetchMyRents,
  fetchPortalOverview,
  landlordOf,
} from '../../../services/tenantPortalService';
import { getApiErrorMessage } from '../../../services/apiError';
import './TenantDashboard.css';

interface TenantDashboardProps {
  user: User;
}

export default function TenantDashboard({ user }: TenantDashboardProps) {
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [leases, setLeases] = useState<PortalLease[]>([]);
  const [rents, setRents] = useState<RentPayment[]>([]);
  const [reminders, setReminders] = useState<RentReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const [overview, myRents, myReminders] = await Promise.all([
          fetchPortalOverview(),
          fetchMyRents(),
          fetchMyReminders(),
        ]);
        if (cancelled) return;
        setTenant(overview.linked ? toTenant(overview) : null);
        setLeases(overview.leases);
        setRents(myRents);
        setReminders(myReminders);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Impossible de charger votre espace locataire.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (loading) {
    return <div className="tenant-dashboard-loading">Chargement de votre espace locataire...</div>;
  }

  if (error) {
    return (
      <div className="tenant-dashboard-empty" role="alert">
        <h3>Espace locataire indisponible</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="tenant-dashboard-empty">
        <h3>Espace Locataire non configuré</h3>
        <p>
          Aucun dossier de location n&apos;est associé à cette adresse e-mail ({user.email}).
          Demandez à votre propriétaire de vous enregistrer avec cette adresse.
        </p>
      </div>
    );
  }

  const activeLandlord = leases.find((lease) => lease.status === 'active');

  // Next payment / Alert calculations
  const unpaidRent = rents.find((r) => r.status === 'en retard' || r.status === 'impayé');
  const nextRent = unpaidRent || rents[0]; // fallback to latest rent

  // Check critical legal notifications
  const hasMiseEnDemeure = reminders.some(
    (rem) => rem.type === 'mise_en_demeure' && rem.status !== 'payé',
  );

  const handleDownloadReceipt = (rent: RentPayment) => {
    generateQuittancePDF(rent, landlordOf(rent, leases));
  };

  const getStatusBadgeClass = (status: RentStatus) => {
    switch (status) {
      case 'payé':
        return 'tenant-badge--success';
      case 'à venir':
        return 'tenant-badge--info';
      case 'en retard':
        return 'tenant-badge--warning';
      case 'impayé':
        return 'tenant-badge--danger';
    }
  };

  const getStatusLabel = (status: RentStatus) => {
    switch (status) {
      case 'payé':
        return 'Payé';
      case 'à venir':
        return 'À venir';
      case 'en retard':
        return 'En retard';
      case 'impayé':
        return 'Impayé';
    }
  };

  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  return (
    <div className="tenant-dashboard-container ui-page">
      {/* Page Header */}
      <div className="tenant-dashboard-header ui-page-head">
        <div>
          <h2 className="tenant-dashboard-title sr-only">Mon Espace Locataire</h2>
          <p className="tenant-dashboard-subtitle ui-page-intro">
            Consultez votre contrat de bail, téléchargez vos quittances de loyer et suivez vos
            règlements.
          </p>
        </div>
      </div>

      {/* Alerts Banner widget */}
      <div className="tenant-alerts-section">
        {hasMiseEnDemeure ? (
          <div className="tenant-alert-banner tenant-alert-banner--danger">
            <span className="alert-icon">
              <Icon name="alert" size={16} />
            </span>
            <div className="alert-content">
              <h3 className="alert-title">Mise en demeure de payer reçue</h3>
              <p className="alert-text">
                Un courrier officiel de mise en demeure a été émis pour le règlement de vos impayés.
                Veuillez régulariser la situation dans les plus brefs délais afin d'éviter toute
                procédure contentieuse.
              </p>
            </div>
          </div>
        ) : unpaidRent ? (
          <div className="tenant-alert-banner tenant-alert-banner--warning">
            <span className="alert-icon">
              <Icon name="alert" size={16} />
            </span>
            <div className="alert-content">
              <h3 className="alert-title">Loyer en attente de règlement</h3>
              <p className="alert-text">
                Votre loyer pour la période de <strong>{unpaidRent.period}</strong> (
                {formatCurrency(unpaidRent.amount)}) est en retard de paiement. Date d'échéance :{' '}
                {formatDate(unpaidRent.dueDate)}.
              </p>
            </div>
          </div>
        ) : (
          <div className="tenant-alert-banner tenant-alert-banner--success">
            <span className="alert-icon">
              <Icon name="check" size={16} />
            </span>
            <div className="alert-content">
              <h3 className="alert-title">Situation à jour</h3>
              <p className="alert-text">
                Tous vos loyers sont payés. Aucun retard de paiement ou alerte en cours. Merci !
              </p>
            </div>
          </div>
        )}
      </div>

      {/* KPI Cards Row */}
      <div className="tenant-kpi-row">
        <div className="tenant-kpi-card">
          <div className="tenant-kpi-info">
            <span className="tenant-kpi-label">Loyer mensuel hors charges</span>
            <span className="tenant-kpi-value">
              {formatCurrency(tenant.activeLease?.monthlyRent || 0)}
            </span>
            <span className="tenant-kpi-detail">
              Charges : +{formatCurrency(tenant.activeLease?.charges || 0)}/mois
            </span>
          </div>
          <div className="tenant-kpi-icon">
            <Icon name="euro" size={16} />
          </div>
        </div>

        <div className="tenant-kpi-card">
          <div className="tenant-kpi-info">
            <span className="tenant-kpi-label">Bail</span>
            <span
              className="tenant-kpi-value"
              style={{
                color: 'var(--color-success)',
                fontSize: 'var(--font-size-xl)',
                marginTop: '8px',
              }}
            >
              En cours
            </span>
            <span className="tenant-kpi-detail">
              Débuté le {tenant.activeLease ? formatDate(tenant.activeLease.leaseStart) : ''}
            </span>
          </div>
          <div className="tenant-kpi-icon">
            <Icon name="doc" size={16} />
          </div>
        </div>

        {nextRent && (
          <div
            className={`tenant-kpi-card ${nextRent.status !== 'payé' ? 'tenant-kpi-card--highlight' : ''}`}
          >
            <div className="tenant-kpi-info">
              <span className="tenant-kpi-label">Dernier loyer ({nextRent.period})</span>
              <span className="tenant-kpi-value">{formatCurrency(nextRent.amount)}</span>
              <span
                className={`tenant-status-indicator tenant-status-indicator--${nextRent.status}`}
              >
                {getStatusLabel(nextRent.status)} (Échéance : {formatDate(nextRent.dueDate)})
              </span>
            </div>
            <div className="tenant-kpi-icon">
              <Icon name="calendar" size={16} />
            </div>
          </div>
        )}
      </div>

      {/* Main details Split grid */}
      <div className="tenant-main-split">
        {/* Left Side: History of Rents & receipts */}
        <div className="tenant-history-panel">
          <h3 className="tenant-panel-title">Loyers et quittances</h3>

          {rents.length === 0 ? (
            <div className="tenant-history-empty">Aucun loyer enregistré dans l'historique.</div>
          ) : (
            <div className="tenant-table-wrapper">
              <table className="tenant-table">
                <thead>
                  <tr>
                    <th>Période</th>
                    <th>Échéance</th>
                    <th>Montant</th>
                    <th>Statut</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rents.map((r) => (
                    <tr key={r.id}>
                      <td className="tenant-cell-bold" data-label="Période">
                        {r.period}
                      </td>
                      <td data-label="Échéance">{formatDate(r.dueDate)}</td>
                      <td data-label="Montant">{formatCurrency(r.amount)}</td>
                      <td data-label="Statut">
                        <span className={`tenant-badge ${getStatusBadgeClass(r.status)}`}>
                          {getStatusLabel(r.status)}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }} data-label="Actions">
                        {r.status === 'payé' ? (
                          <button
                            type="button"
                            className="tenant-btn-download"
                            onClick={() => handleDownloadReceipt(r)}
                            title="Télécharger la quittance au format PDF"
                          >
                            <Icon name="doc" size={16} /> Quittance PDF
                          </button>
                        ) : (
                          <span className="tenant-no-action">Pas de quittance</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Side: Lease details card */}
        {tenant.activeLease && (
          <div className="tenant-lease-panel">
            <h3 className="tenant-panel-title">Détails de mon Logement</h3>

            <div className="tenant-lease-card">
              <div className="lease-card-header">
                <span className="lease-home-icon">
                  <Icon name="home" size={16} />
                </span>
                <div>
                  <h4 className="lease-property-name">{tenant.activeLease.propertyName}</h4>
                  <p className="lease-property-address">
                    <Icon name="pin" size={16} /> {tenant.activeLease.propertyAddress}
                  </p>
                </div>
              </div>

              <div className="lease-specs-grid">
                <div className="lease-spec-item">
                  <span className="spec-label">Bailleur</span>
                  <span className="spec-value">
                    {activeLandlord ? (
                      <>
                        {activeLandlord.ownerName} (
                        <a href={`mailto:${activeLandlord.ownerEmail}`}>
                          {activeLandlord.ownerEmail}
                        </a>
                        )
                      </>
                    ) : (
                      'Non renseigné'
                    )}
                  </span>
                </div>
                <div className="lease-spec-item">
                  <span className="spec-label">Durée du bail</span>
                  <span className="spec-value">{tenant.activeLease.leaseDuration}</span>
                </div>
                <div className="lease-spec-item">
                  <span className="spec-label">Dépôt de garantie</span>
                  <span className="spec-value">
                    {formatCurrency(tenant.activeLease.securityDeposit ?? 0)}
                  </span>
                </div>
                <div className="lease-spec-item">
                  <span className="spec-label">Entretien & Dépannage</span>
                  <span className="spec-value">
                    Signalez tout problème technique depuis la page « Incidents ».
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Adapte la vue du portail au modèle `Tenant` utilisé par l'affichage. */
function toTenant(overview: PortalOverview): Tenant {
  const active = overview.leases.find((lease) => lease.status === 'active');

  return {
    id: 'me',
    ...overview.profile,
    status: active ? 'active' : 'inactive',
    activeLease: active
      ? {
          leaseId: active.leaseId,
          propertyId: active.propertyId,
          propertyName: active.propertyName,
          propertyAddress: active.propertyAddress,
          monthlyRent: active.monthlyRent,
          charges: active.charges,
          leaseStart: active.leaseStart,
          leaseEnd: active.leaseEnd,
          leaseDuration: active.leaseDuration,
          securityDeposit: active.deposit,
        }
      : undefined,
    previousLeases: overview.leases
      .filter((lease) => lease.status === 'ended')
      .map((lease) => ({
        leaseId: lease.leaseId,
        propertyId: lease.propertyId,
        propertyName: lease.propertyName,
        leaseStart: lease.leaseStart,
        leaseEnd: lease.terminatedAt ?? lease.leaseEnd ?? '',
      })),
  };
}
