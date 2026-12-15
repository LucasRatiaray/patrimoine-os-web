import { useState, useEffect } from 'react';
import { Icon, type IconName } from '../ui/Icon';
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

const RENT_BADGE: Record<RentStatus, { tone: string; icon: IconName }> = {
  payé: { tone: 'ui-badge-ok', icon: 'check' },
  'à venir': { tone: 'ui-badge-info', icon: 'clock' },
  'en retard': { tone: 'ui-badge-warn', icon: 'alert' },
  impayé: { tone: 'ui-badge-bad', icon: 'alert' },
};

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
    <div className="rent-tracking-container ui-page">
      <div className="ui-page-head">
        <p className="ui-page-intro">
          Les échéances sont créées à partir des baux : encaissez les loyers, relancez les retards
          et téléchargez les quittances.
        </p>
      </div>

      {/* KPI summary Row */}
      <div className="rent-kpi-grid">
        <div className="rent-kpi-card rent-kpi-card--collected">
          <div className="rent-kpi-content">
            <span className="rent-kpi-label">Loyers encaissés</span>
            <span className="rent-kpi-value">{formatCurrency(totalCollected)}</span>
          </div>
          <div className="rent-kpi-icon-wrapper" aria-hidden="true">
            <Icon name="euro" size={20} />
          </div>
        </div>

        <div className="rent-kpi-card rent-kpi-card--late">
          <div className="rent-kpi-content">
            <span className="rent-kpi-label">Loyers en retard</span>
            <span className="rent-kpi-value">{formatCurrency(totalLate)}</span>
          </div>
          <div className="rent-kpi-icon-wrapper" aria-hidden="true">
            <Icon name="clock" size={20} />
          </div>
        </div>

        <div className="rent-kpi-card rent-kpi-card--unpaid">
          <div className="rent-kpi-content">
            <span className="rent-kpi-label">Loyers impayés</span>
            <span className="rent-kpi-value">{formatCurrency(totalUnpaid)}</span>
          </div>
          <div className="rent-kpi-icon-wrapper" aria-hidden="true">
            <Icon name="alert" size={20} />
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className="rent-filter-section ui-toolbar">
        <div className="rent-filter-group">
          <div className="rent-filter-item">
            <label className="rent-filter-label" htmlFor="rent-status-filter">
              Statut
            </label>
            <select
              id="rent-status-filter"
              className="rent-filter-select ui-select"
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
              className="rent-filter-select ui-select"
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
              className="rent-filter-select ui-select"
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
          <button
            type="button"
            className="ui-btn ui-btn-ghost ui-btn-sm"
            onClick={handleResetFilters}
          >
            Réinitialiser
          </button>
        )}
      </div>

      {error && (
        <p className="ui-alert" role="alert">
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}

      {/* Rent List Table */}
      <div className="rent-table-wrapper ui-panel ui-table-wrap">
        {loading ? (
          <div className="rent-loading-spinner" aria-busy="true" aria-label="Chargement">
            <div className="spinner-bar" />
            <p>Chargement des loyers...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="ui-empty rent-empty">
            <span className="ui-empty-icon">
              <Icon name="euro" size={24} />
            </span>
            <h3>Aucune échéance trouvée</h3>
            <p>
              Les échéances sont générées automatiquement à partir des baux. Signez un bail ou
              modifiez vos filtres.
            </p>
          </div>
        ) : (
          <table className="rent-table ui-table ui-table-cards">
            <caption className="sr-only">Échéances de loyer</caption>
            <thead>
              <tr>
                <th scope="col">Locataire</th>
                <th scope="col">Bien</th>
                <th scope="col">Période</th>
                <th scope="col" aria-sort={sortOrder === 'asc' ? 'ascending' : 'descending'}>
                  <button type="button" className="ui-sort-btn" onClick={toggleSort}>
                    Échéance
                    <Icon
                      name="chevronDown"
                      size={14}
                      className={sortOrder === 'asc' ? 'ui-sort-asc' : undefined}
                    />
                    <span className="sr-only">
                      {sortOrder === 'asc'
                        ? ', triée de la plus ancienne à la plus récente'
                        : ', triée de la plus récente à la plus ancienne'}
                    </span>
                  </button>
                </th>
                <th scope="col" className="ui-num">
                  Montant
                </th>
                <th scope="col">Statut</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="rent-cell-tenant">
                      <div className="tenant-avatar-small" aria-hidden="true">
                        {p.tenantName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </div>
                      <span>{p.tenantName}</span>
                    </div>
                  </td>
                  <td className="rent-cell-property" data-label="Bien">
                    <div>
                      <div className="prop-name-text">{p.propertyName}</div>
                      <div className="prop-address-text">{p.propertyAddress}</div>
                    </div>
                  </td>
                  <td data-label="Période">{p.period}</td>
                  <td data-label="Échéance">{formatDate(p.dueDate)}</td>
                  <td className="rent-cell-amount ui-num" data-label="Montant">
                    {formatCurrency(p.amount)}
                  </td>
                  <td data-label="Statut">
                    <span className={`ui-badge ${RENT_BADGE[p.status].tone}`}>
                      <Icon name={RENT_BADGE[p.status].icon} size={13} />
                      {getStatusLabel(p.status)}
                    </span>
                  </td>
                  <td>
                    <div className="rent-actions-container">
                      {p.status === 'payé' ? (
                        <button
                          type="button"
                          className="ui-btn ui-btn-secondary ui-btn-sm"
                          onClick={() => handleDownloadReceipt(p)}
                          aria-label={`Télécharger la quittance de ${p.tenantName}, ${p.period}`}
                        >
                          <Icon name="doc" size={16} /> Quittance
                        </button>
                      ) : (
                        <div className="rent-actions-row">
                          <button
                            type="button"
                            className="ui-btn ui-btn-primary ui-btn-sm"
                            onClick={() => handleEncaisser(p)}
                            aria-label={`Encaisser le loyer de ${p.tenantName}, ${p.period}`}
                          >
                            <Icon name="euro" size={16} /> Encaisser
                          </button>
                          {p.status !== 'à venir' && (
                            <button
                              type="button"
                              className="ui-btn ui-btn-secondary ui-btn-sm"
                              onClick={() => handleOpenReminders(p)}
                              aria-label={`Relances pour le loyer de ${p.tenantName}, ${p.period}`}
                            >
                              <Icon name="bell" size={16} /> Relances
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
