import { useState, useEffect } from 'react';
import { fetchRents } from '../../services/rentService';
import { fetchAllProperties } from '../../services/propertyService';
import { getApiErrorMessage } from '../../services/apiError';
import type { Property } from '../../types/property';
import type { RentPayment, RentStatus } from '../../types/rent';
import PaymentForm from './PaymentForm';
import RemindersModal from './RemindersModal';
import { generateQuittancePDF, type Landlord } from '../../services/pdfGenerator';
import { useAuthStore } from '../../store/authStore';
import './RentTracking.css';

export default function RentTracking() {
  const user = useAuthStore((state) => state.user);
  const landlord: Landlord = {
    name: user ? `${user.firstName} ${user.lastName}` : '',
    email: user?.email ?? '',
  };
  const [payments, setPayments] = useState<RentPayment[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [selectedStatus, setSelectedStatus] = useState<'all' | RentStatus>('all');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [refreshKey, setRefreshKey] = useState(0);

  // Payment Form states
  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [selectedPaymentForForm, setSelectedPaymentForForm] = useState<RentPayment | null>(null);

  // Reminders states
  const [isRemindersModalOpen, setIsRemindersModalOpen] = useState(false);
  const [selectedPaymentForReminders, setSelectedPaymentForReminders] =
    useState<RentPayment | null>(null);

  const [properties, setProperties] = useState<Property[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Les 12 derniers mois (clé AAAA-MM attendue par l'API)
  const periods = lastTwelveMonths();

  useEffect(() => {
    fetchAllProperties()
      .then(setProperties)
      .catch((err) => setError(getApiErrorMessage(err, 'Impossible de charger les biens.')));
  }, []);

  // Fetch payments
  useEffect(() => {
    const loadPayments = async () => {
      setLoading(true);
      try {
        const data = await fetchRents({
          status: selectedStatus,
          propertyId: selectedPropertyId || undefined,
          period: selectedPeriod || undefined,
          sortOrder: sortOrder,
        });
        setPayments(data);
        setError(null);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Impossible de charger les loyers.'));
      } finally {
        setLoading(false);
      }
    };
    loadPayments();
  }, [selectedStatus, selectedPropertyId, selectedPeriod, sortOrder, refreshKey]);

  // Calculations for summary boxes (based on currently visible/filtered payments)
  const totalCollected = payments
    .filter((p) => p.status === 'payé')
    .reduce((sum, p) => sum + (p.amountPaid ?? p.amount), 0);

  const totalLate = payments
    .filter((p) => p.status === 'en retard')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalUnpaid = payments
    .filter((p) => p.status === 'impayé')
    .reduce((sum, p) => sum + p.amount, 0);

  const handleEncaisser = (payment: RentPayment) => {
    setSelectedPaymentForForm(payment);
    setIsPaymentFormOpen(true);
  };

  const handlePaymentSaved = (paidPayment?: RentPayment) => {
    setRefreshKey((prev) => prev + 1);
    if (paidPayment) {
      generateQuittancePDF(paidPayment, landlord);
    }
  };

  const handleDownloadReceipt = (payment: RentPayment) => {
    generateQuittancePDF(payment, landlord);
  };

  const handleOpenReminders = (payment: RentPayment) => {
    setSelectedPaymentForReminders(payment);
    setIsRemindersModalOpen(true);
  };

  const getStatusBadgeClass = (status: RentStatus) => {
    switch (status) {
      case 'payé':
        return 'rent-badge--success';
      case 'à venir':
        return 'rent-badge--info';
      case 'en retard':
        return 'rent-badge--warning';
      case 'impayé':
        return 'rent-badge--danger';
      default:
        return '';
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
      default:
        return status;
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const toggleSort = () => {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  };

  const handleResetFilters = () => {
    setSelectedStatus('all');
    setSelectedPropertyId('');
    setSelectedPeriod('');
  };

  return (
    <div className="rent-tracking-container">
      {/* Header */}
      <div className="rent-tracking-header">
        <div>
          <h1 className="rent-tracking-title">Suivi des Loyers</h1>
          <p className="rent-tracking-subtitle">
            Consultez les encaissements, gérez les impayés et générez les quittances de loyer.
          </p>
        </div>
      </div>

      {/* KPI summary Row */}
      <div className="rent-kpi-grid">
        <div className="rent-kpi-card rent-kpi-card--collected">
          <div className="rent-kpi-content">
            <span className="rent-kpi-label">Loyers Collectés</span>
            <span className="rent-kpi-value">{formatCurrency(totalCollected)}</span>
          </div>
          <div className="rent-kpi-icon-wrapper">🪙</div>
        </div>

        <div className="rent-kpi-card rent-kpi-card--late">
          <div className="rent-kpi-content">
            <span className="rent-kpi-label">Loyers en Retard</span>
            <span className="rent-kpi-value">{formatCurrency(totalLate)}</span>
          </div>
          <div className="rent-kpi-icon-wrapper">⏳</div>
        </div>

        <div className="rent-kpi-card rent-kpi-card--unpaid">
          <div className="rent-kpi-content">
            <span className="rent-kpi-label">Loyers Impayés</span>
            <span className="rent-kpi-value">{formatCurrency(totalUnpaid)}</span>
          </div>
          <div className="rent-kpi-icon-wrapper">⚠️</div>
        </div>
      </div>

      {/* Filter Section */}
      <div className="rent-filter-section">
        <div className="rent-filter-group">
          <div className="rent-filter-item">
            <label className="rent-filter-label" htmlFor="rent-status-filter">
              Statut
            </label>
            <select
              id="rent-status-filter"
              className="rent-filter-select"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as 'all' | RentStatus)}
            >
              <option value="all">Tous les statuts</option>
              <option value="payé">Payé</option>
              <option value="à venir">À venir</option>
              <option value="en retard">En retard</option>
              <option value="impayé">Impayé</option>
            </select>
          </div>

          <div className="rent-filter-item">
            <label className="rent-filter-label" htmlFor="rent-property-filter">
              Bien immobilier
            </label>
            <select
              id="rent-property-filter"
              className="rent-filter-select"
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
            >
              <option value="">Tous les biens</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rent-filter-item">
            <label className="rent-filter-label" htmlFor="rent-period-filter">
              Période
            </label>
            <select
              id="rent-period-filter"
              className="rent-filter-select"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
            >
              <option value="">Toutes les périodes</option>
              {periods.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(selectedStatus !== 'all' || selectedPropertyId || selectedPeriod) && (
          <button type="button" className="rent-clear-filters-btn" onClick={handleResetFilters}>
            Réinitialiser
          </button>
        )}
      </div>

      {error && (
        <div className="rent-error-banner" role="alert">
          {error}
        </div>
      )}

      {/* Rent List Table */}
      <div className="rent-table-wrapper">
        {loading ? (
          <div className="rent-loading-spinner" aria-busy="true" aria-label="Chargement">
            <div className="spinner-bar" />
            <p>Chargement des loyers...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="rent-empty-state">
            <span className="empty-state-icon">🪙</span>
            <h3>Aucune échéance trouvée</h3>
            <p>
              Les échéances sont générées automatiquement à partir des baux. Signez un bail ou
              modifiez vos filtres.
            </p>
          </div>
        ) : (
          <table className="rent-table">
            <thead>
              <tr>
                <th>Locataire</th>
                <th>Bien Immobilier</th>
                <th>Période</th>
                <th className="sortable-header" onClick={toggleSort} style={{ cursor: 'pointer' }}>
                  Échéance {sortOrder === 'asc' ? '▲' : '▼'}
                </th>
                <th>Montant</th>
                <th>Statut</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="rent-cell-tenant">
                    <div className="tenant-avatar-small">
                      {p.tenantName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')}
                    </div>
                    <span>{p.tenantName}</span>
                  </td>
                  <td className="rent-cell-property">
                    <div className="prop-name-text">{p.propertyName}</div>
                    <div className="prop-address-text">{p.propertyAddress}</div>
                  </td>
                  <td>{p.period}</td>
                  <td>{formatDate(p.dueDate)}</td>
                  <td className="rent-cell-amount">{formatCurrency(p.amount)}</td>
                  <td>
                    <span className={`rent-badge ${getStatusBadgeClass(p.status)}`}>
                      {getStatusLabel(p.status)}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="rent-actions-container">
                      {p.status === 'payé' ? (
                        <button
                          type="button"
                          className="rent-btn-action rent-btn-action--receipt"
                          onClick={() => handleDownloadReceipt(p)}
                          title="Télécharger la quittance"
                        >
                          📄 Quittance
                        </button>
                      ) : (
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="rent-btn-action rent-btn-action--collect"
                            onClick={() => handleEncaisser(p)}
                            title="Encaisser le loyer"
                          >
                            💰 Encaisser
                          </button>
                          {p.status !== 'à venir' && (
                            <button
                              type="button"
                              className="rent-btn-action rent-btn-action--remind"
                              onClick={() => handleOpenReminders(p)}
                              title="Gérer les relances"
                              style={{
                                backgroundColor: 'var(--color-bg-page)',
                                color: 'var(--color-text-primary)',
                                border: '1px solid var(--color-border)',
                              }}
                            >
                              🔔 Relances
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <PaymentForm
        isOpen={isPaymentFormOpen}
        onClose={() => {
          setIsPaymentFormOpen(false);
          setSelectedPaymentForForm(null);
        }}
        onSave={handlePaymentSaved}
        payment={selectedPaymentForForm}
      />

      <RemindersModal
        isOpen={isRemindersModalOpen}
        onClose={() => {
          setIsRemindersModalOpen(false);
          setSelectedPaymentForReminders(null);
        }}
        payment={selectedPaymentForReminders}
      />
    </div>
  );
}

const MONTH_NAMES = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

/** Les 12 derniers mois, du plus récent au plus ancien. */
function lastTwelveMonths(now: Date = new Date()): Array<{ key: string; label: string }> {
  return Array.from({ length: 12 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = date.getMonth();
    return {
      key: `${date.getFullYear()}-${String(month + 1).padStart(2, '0')}`,
      label: `${MONTH_NAMES[month]} ${date.getFullYear()}`,
    };
  });
}
