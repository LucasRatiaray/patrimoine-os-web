import { useState, useEffect } from 'react';
import { Icon } from '../../ui/Icon';
import type { User } from '../../../types/api';
import type { RentPayment, RentStatus } from '../../../types/rent';
import { generateQuittancePDF, type Landlord } from '../../../services/pdfGenerator';
import { fetchRents } from '../../../services/rentService';
import {
  fetchMyRents,
  fetchPortalOverview,
  landlordOf,
} from '../../../services/tenantPortalService';
import { getApiErrorMessage } from '../../../services/apiError';
import type { PortalLease } from '../../../types/tenantPortal';
import './ReceiptsPortal.css';

interface ReceiptsPortalProps {
  user: User;
}

export default function ReceiptsPortal({ user }: ReceiptsPortalProps) {
  const [rents, setRents] = useState<RentPayment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RentStatus>('all');
  const [loading, setLoading] = useState(false);

  const [leases, setLeases] = useState<PortalLease[]>([]);
  const [error, setError] = useState<string | null>(null);
  const isTenant = user.role === 'TENANT';

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        // Le locataire voit ses échéances ; le propriétaire, celles de ses baux.
        if (isTenant) {
          const [overview, myRents] = await Promise.all([fetchPortalOverview(), fetchMyRents()]);
          if (cancelled) return;
          setLeases(overview.leases);
          setRents(myRents);
        } else {
          const ownerRents = await fetchRents({ sortOrder: 'desc' });
          if (cancelled) return;
          setRents(ownerRents);
        }
        setError(null);
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err, 'Impossible de charger les quittances.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [isTenant]);

  const landlordFor = (rent: RentPayment): Landlord =>
    isTenant
      ? landlordOf(rent, leases)
      : { name: `${user.firstName} ${user.lastName}`, email: user.email };

  const handleDownloadReceipt = (rent: RentPayment) => {
    generateQuittancePDF(rent, landlordFor(rent));
  };

  const getStatusBadgeClass = (status: RentStatus) => {
    switch (status) {
      case 'payé':
        return 'receipt-badge--success';
      case 'à venir':
        return 'receipt-badge--info';
      case 'en retard':
        return 'receipt-badge--warning';
      case 'impayé':
        return 'receipt-badge--danger';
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

  // Filter rents
  const filteredRents = rents.filter((r) => {
    const matchesSearch =
      r.period.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.tenantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.propertyName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="receipts-portal-loading">Chargement de l'historique des quittances...</div>
    );
  }

  return (
    <div className="receipts-portal-container ui-page">
      {/* Header */}
      <div className="receipts-portal-header ui-page-head">
        <h2 className="receipts-portal-title sr-only">Quittances & Historique des Paiements</h2>
        <p className="receipts-portal-subtitle ui-page-intro">
          {user.role === 'TENANT'
            ? "Accédez à toutes vos quittances de loyer émises et suivez l'état de vos règlements."
            : "Consultez et téléchargez les quittances de loyer de l'ensemble de vos locataires."}
        </p>
      </div>

      {error && (
        <div className="receipts-error-banner" role="alert">
          {error}
        </div>
      )}

      {/* Filter and Search controls */}
      <div className="receipts-filter-bar">
        <div className="receipts-search-input">
          <span className="search-icon">
            <Icon name="search" size={16} />
          </span>
          <input
            type="search"
            aria-label="Rechercher une quittance"
            placeholder={
              user.role === 'TENANT'
                ? 'Rechercher par période ou logement...'
                : 'Rechercher par locataire, bien, période...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            id="receipt-search"
          />
        </div>

        <div className="receipts-filter-group">
          <label htmlFor="receipt-status-filter" className="filter-label">
            Statut
          </label>
          <select
            id="receipt-status-filter"
            className="receipts-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
          >
            <option value="all">Tous les statuts</option>
            <option value="payé">Payé (Quittance dispo)</option>
            <option value="en retard">En retard</option>
            <option value="impayé">Impayé</option>
          </select>
        </div>
      </div>

      {/* Main List Table */}
      <div className="receipts-list-card">
        {filteredRents.length === 0 ? (
          <div className="receipts-empty-state">
            <span className="empty-icon">
              <Icon name="folder" size={16} />
            </span>
            <h4>Aucun loyer ou quittance trouvé</h4>
            <p>Essayez de modifier vos critères de recherche ou vos filtres.</p>
          </div>
        ) : (
          <div className="receipts-table-wrapper">
            <table className="receipts-table">
              <thead>
                <tr>
                  {user.role !== 'TENANT' && <th>Locataire</th>}
                  <th>Bien immobilier</th>
                  <th>Période</th>
                  <th>Échéance</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th style={{ textAlign: 'right' }}>Téléchargement</th>
                </tr>
              </thead>
              <tbody>
                {filteredRents.map((r) => (
                  <tr key={r.id}>
                    {user.role !== 'TENANT' && (
                      <td className="receipt-cell-bold" data-label="Locataire">
                        {r.tenantName}
                      </td>
                    )}
                    <td data-label="Bien immobilier">
                      <div>
                        <div className="receipt-property-name">{r.propertyName}</div>
                        <div className="receipt-property-address">{r.propertyAddress}</div>
                      </div>
                    </td>
                    <td className="receipt-cell-bold" data-label="Période">
                      {r.period}
                    </td>
                    <td data-label="Échéance">{formatDate(r.dueDate)}</td>
                    <td className="receipt-cell-bold" data-label="Montant">
                      {formatCurrency(r.amount)}
                    </td>
                    <td data-label="Statut">
                      <span className={`receipt-badge ${getStatusBadgeClass(r.status)}`}>
                        {getStatusLabel(r.status)}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }} data-label="Quittance">
                      {r.status === 'payé' ? (
                        <button
                          type="button"
                          className="receipt-btn-action"
                          onClick={() => handleDownloadReceipt(r)}
                          aria-label={`Télécharger la quittance PDF, ${r.tenantName}, ${r.period}`}
                        >
                          <Icon name="doc" size={16} /> Télécharger
                        </button>
                      ) : (
                        <span className="receipt-no-doc">Non disponible</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
