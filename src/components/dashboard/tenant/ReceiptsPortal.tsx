import { useState, useEffect } from 'react';
import type { User } from '../../../types/api';
import type { RentPayment, RentStatus } from '../../../types/rent';
import { MOCK_TENANTS } from '../../../mocks/tenantPortalDemoData';
import { MOCK_RENTS } from '../../../mocks/tenantPortalDemoData';
import { generateQuittancePDF } from '../../../services/pdfGenerator';
import './ReceiptsPortal.css';

interface ReceiptsPortalProps {
  user: User;
}

export default function ReceiptsPortal({ user }: ReceiptsPortalProps) {
  const [rents, setRents] = useState<RentPayment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RentStatus>('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user.role === 'TENANT') {
      // Load rents only for this tenant
      const currentTenant =
        MOCK_TENANTS.find((t) => t.email.toLowerCase() === user.email.toLowerCase()) ||
        MOCK_TENANTS[0];

      if (currentTenant) {
        const tenantRents = MOCK_RENTS.filter((r) => r.tenantId === currentTenant.id);
        tenantRents.sort((a, b) => b.dueDate.localeCompare(a.dueDate));
        setRents(tenantRents);
      }
    } else {
      // Owner or Admin sees all rents
      const allRents = [...MOCK_RENTS];
      allRents.sort((a, b) => b.dueDate.localeCompare(a.dueDate));
      setRents(allRents);
    }
    setLoading(false);
  }, [user]);

  const handleDownloadReceipt = (rent: RentPayment) => {
    generateQuittancePDF(rent);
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
    <div className="receipts-portal-container">
      {/* Header */}
      <div className="receipts-portal-header">
        <h1 className="receipts-portal-title">Quittances & Historique des Paiements</h1>
        <p className="receipts-portal-subtitle">
          {user.role === 'TENANT'
            ? "Accédez à toutes vos quittances de loyer émises et suivez l'état de vos règlements."
            : "Consultez et téléchargez les quittances de loyer de l'ensemble de vos locataires."}
        </p>
      </div>

      {/* Filter and Search controls */}
      <div className="receipts-filter-bar">
        <div className="receipts-search-input">
          <span className="search-icon">🔍</span>
          <input
            type="text"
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
            <span className="empty-icon">📂</span>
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
                      <div className="receipt-property-name">{r.propertyName}</div>
                      <div className="receipt-property-address">{r.propertyAddress}</div>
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
                    <td style={{ textAlign: 'right' }} data-label="Téléchargement">
                      {r.status === 'payé' ? (
                        <button
                          type="button"
                          className="receipt-btn-action"
                          onClick={() => handleDownloadReceipt(r)}
                          title="Télécharger la quittance au format PDF"
                        >
                          📄 Quittance PDF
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
