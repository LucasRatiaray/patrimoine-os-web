import { useState, useEffect } from 'react';
import { fetchTenants } from '../../services/tenantService';
import type { Tenant } from '../../types/tenant';
import LeaseForm from '../properties/LeaseForm';
import './TenantList.css';

interface TenantListProps {
  onNavigateToProperty: (propertyId: string) => void;
}

export default function TenantList({ onNavigateToProperty }: TenantListProps) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [isLeaseFormOpen, setIsLeaseFormOpen] = useState(false);
  const [leaseFormTenantId, setLeaseFormTenantId] = useState<string | undefined>(undefined);
  const [refreshKey, setRefreshKey] = useState(0);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(searchInput);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Load tenants
  useEffect(() => {
    const loadTenants = async () => {
      setLoading(true);
      const data = await fetchTenants(search);
      setTenants(data);
      if (data.length > 0) {
        // Automatically select the first tenant in the list on load if current selection is not there
        const stillExists = selectedTenant ? data.find((t) => t.id === selectedTenant.id) : null;
        setSelectedTenant(stillExists || data[0]);
      } else {
        setSelectedTenant(null);
      }
      setLoading(false);
    };
    loadTenants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, refreshKey]);

  const getStatusLabel = (status: 'active' | 'inactive') => {
    return status === 'active' ? 'Bail Actif' : 'Historique';
  };

  const getStatusClass = (status: 'active' | 'inactive') => {
    return status === 'active' ? 'status-badge--active' : 'status-badge--inactive';
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleOpenLeaseForm = (tenantId: string) => {
    setLeaseFormTenantId(tenantId);
    setIsLeaseFormOpen(true);
  };

  const handleLeaseSaved = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="tenants-container">
      {/* Search & Header bar */}
      <div className="tenants-header-section">
        <div>
          <h1 className="tenants-page-title">Gestion des Locataires</h1>
          <p className="tenants-page-subtitle">
            Suivez les occupants, consultez leurs coordonnées et accédez à l'historique des baux.
          </p>
        </div>
      </div>

      <div className="tenants-split-layout">
        {/* Left pane: Search + List */}
        <div className="tenants-list-pane">
          <div className="tenant-search-bar">
            <svg
              className="tenant-search-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="tenant-search-input"
              placeholder="Rechercher par locataire ou bien..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Rechercher un locataire"
            />
            {searchInput && (
              <button
                className="tenant-search-clear"
                onClick={() => setSearchInput('')}
                aria-label="Effacer la recherche"
              >
                ✕
              </button>
            )}
          </div>

          <div className="tenant-cards-scroll-area">
            {loading ? (
              <div className="tenants-loading-spinner" aria-busy="true" aria-label="Chargement">
                <div className="spinner-bar" />
                <p>Chargement des locataires...</p>
              </div>
            ) : tenants.length === 0 ? (
              <div className="tenants-empty-state">
                <span className="empty-state-icon">👤</span>
                <h3>Aucun locataire trouvé</h3>
                <p>Modifiez vos critères de recherche pour trouver un occupant.</p>
                {searchInput && (
                  <button className="reset-filters-btn" onClick={() => setSearchInput('')}>
                    Réinitialiser la recherche
                  </button>
                )}
              </div>
            ) : (
              <div className="tenant-cards-list">
                {tenants.map((tenant) => (
                  <div
                    key={tenant.id}
                    className={`tenant-card ${selectedTenant?.id === tenant.id ? 'tenant-card--active' : ''}`}
                    onClick={() => setSelectedTenant(tenant)}
                  >
                    <div className="tenant-avatar-wrapper">
                      <div className="tenant-avatar">
                        {tenant.firstName.charAt(0).toUpperCase()}
                        {tenant.lastName.charAt(0).toUpperCase()}
                      </div>
                    </div>
                    <div className="tenant-card-info">
                      <div className="tenant-card-header">
                        <span className="tenant-card-name">
                          {tenant.firstName} {tenant.lastName}
                        </span>
                        <span className={`status-badge ${getStatusClass(tenant.status)}`}>
                          {getStatusLabel(tenant.status)}
                        </span>
                      </div>
                      <span className="tenant-card-email">{tenant.email}</span>
                      <span className="tenant-card-property">
                        {tenant.activeLease ? (
                          <>🏠 {tenant.activeLease.propertyName}</>
                        ) : (
                          <span className="no-active-lease">Pas de bail actif</span>
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right pane: Detailed profile sheet */}
        <div className="tenants-detail-pane">
          {selectedTenant ? (
            <div className="tenant-profile-card">
              {/* Profile Header */}
              <div className="profile-header-block">
                <div className="profile-avatar-large">
                  {selectedTenant.firstName.charAt(0).toUpperCase()}
                  {selectedTenant.lastName.charAt(0).toUpperCase()}
                </div>
                <div className="profile-meta-title">
                  <h2>
                    {selectedTenant.firstName} {selectedTenant.lastName}
                  </h2>
                  <span className={`status-badge ${getStatusClass(selectedTenant.status)}`}>
                    {getStatusLabel(selectedTenant.status)}
                  </span>
                </div>
              </div>

              {/* Profile Body Sections */}
              <div className="profile-body-sections">
                {/* Contact information */}
                <div className="profile-section">
                  <h3 className="profile-section-title">Coordonnées de Contact</h3>
                  <div className="contact-details-grid">
                    <div className="contact-detail-item">
                      <span className="contact-label">Email</span>
                      <a
                        href={`mailto:${selectedTenant.email}`}
                        className="contact-value link-email"
                      >
                        ✉️ {selectedTenant.email}
                      </a>
                    </div>
                    <div className="contact-detail-item">
                      <span className="contact-label">Téléphone</span>
                      <a href={`tel:${selectedTenant.phone}`} className="contact-value link-phone">
                        📞 {selectedTenant.phone}
                      </a>
                    </div>
                  </div>
                </div>

                {/* Active Lease details */}
                <div className="profile-section">
                  <h3 className="profile-section-title">Bail Actuel</h3>
                  {selectedTenant.activeLease ? (
                    <div className="active-lease-card">
                      <div className="lease-property-title">
                        <h4>{selectedTenant.activeLease.propertyName}</h4>
                        <p className="lease-property-address">
                          📍 {selectedTenant.activeLease.propertyAddress}
                        </p>
                      </div>
                      <div className="lease-specs-grid">
                        <div className="lease-spec-item">
                          <span className="spec-label">Loyer Hors Charges</span>
                          <span className="spec-value">
                            {formatCurrency(selectedTenant.activeLease.monthlyRent)}
                          </span>
                        </div>
                        <div className="lease-spec-item">
                          <span className="spec-label">Charges</span>
                          <span className="spec-value">
                            {formatCurrency(selectedTenant.activeLease.charges)}/mois
                          </span>
                        </div>
                        <div className="lease-spec-item">
                          <span className="spec-label">Date d'entrée</span>
                          <span className="spec-value">
                            {formatDate(selectedTenant.activeLease.leaseStart)}
                          </span>
                        </div>
                        <div className="lease-spec-item">
                          <span className="spec-label">Durée & Type</span>
                          <span className="spec-value">
                            {selectedTenant.activeLease.leaseDuration}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-consult-lease"
                        onClick={() => onNavigateToProperty(selectedTenant.activeLease!.propertyId)}
                      >
                        Consulter le bail & le bien →
                      </button>
                    </div>
                  ) : (
                    <div className="no-active-lease-banner">
                      <span className="no-lease-icon">📄</span>
                      <p>Ce locataire n'a pas de bail actif en cours.</p>
                      <button
                        type="button"
                        className="btn-assign-lease"
                        onClick={() => handleOpenLeaseForm(selectedTenant.id)}
                      >
                        🔑 Assigner un bail
                      </button>
                    </div>
                  )}
                </div>

                {/* Lease History */}
                {selectedTenant.previousLeases && selectedTenant.previousLeases.length > 0 && (
                  <div className="profile-section">
                    <h3 className="profile-section-title">Historique des baux</h3>
                    <div className="previous-leases-list">
                      {selectedTenant.previousLeases.map((lease, index) => (
                        <div key={index} className="previous-lease-item">
                          <div className="prev-lease-info">
                            <span className="prev-property-name">{lease.propertyName}</span>
                            <span className="prev-lease-dates">
                              Du {formatDate(lease.leaseStart)} au {formatDate(lease.leaseEnd)}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="btn-prev-lease-view"
                            onClick={() => onNavigateToProperty(lease.propertyId)}
                            title="Voir l'historique du bien"
                          >
                            👁️
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="tenant-profile-placeholder">
              <span className="placeholder-icon">👥</span>
              <h3>Aucun profil sélectionné</h3>
              <p>Sélectionnez un locataire dans la liste pour voir sa fiche détaillée.</p>
            </div>
          )}
        </div>
      </div>
      <LeaseForm
        isOpen={isLeaseFormOpen}
        onClose={() => {
          setIsLeaseFormOpen(false);
          setLeaseFormTenantId(undefined);
        }}
        onSave={handleLeaseSaved}
        preselectedTenantId={leaseFormTenantId}
      />
    </div>
  );
}
