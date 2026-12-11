import { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { deleteTenant, fetchTenants } from '../../services/tenantService';
import { getApiErrorMessage } from '../../services/apiError';
import type { Tenant } from '../../types/tenant';
import LeaseForm from '../properties/LeaseForm';
import TenantForm from './TenantForm';
import TerminateLeaseModal from './TerminateLeaseModal';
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
  const [error, setError] = useState<string | null>(null);
  const [isTenantFormOpen, setIsTenantFormOpen] = useState(false);
  const [editedTenant, setEditedTenant] = useState<Tenant | null>(null);
  const [isTerminateOpen, setIsTerminateOpen] = useState(false);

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
      try {
        const data = await fetchTenants(search);
        setTenants(data);
        setError(null);
        // Garde la sélection courante si elle existe toujours, sinon le premier
        const stillExists = selectedTenant ? data.find((t) => t.id === selectedTenant.id) : null;
        setSelectedTenant(stillExists || data[0] || null);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Impossible de charger les locataires.'));
      } finally {
        setLoading(false);
      }
    };
    loadTenants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, refreshKey]);

  const getStatusLabel = (status: 'active' | 'inactive') => {
    return status === 'active' ? 'Bail en cours' : 'Sans bail';
  };

  const getStatusClass = (status: 'active' | 'inactive') => {
    return status === 'active' ? 'ui-badge-ok' : 'ui-badge-neutral';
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

  const handleOpenCreate = () => {
    setEditedTenant(null);
    setIsTenantFormOpen(true);
  };

  const handleOpenEdit = (tenant: Tenant) => {
    setEditedTenant(tenant);
    setIsTenantFormOpen(true);
  };

  const handleTenantSaved = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setRefreshKey((prev) => prev + 1);
  };

  const handleDelete = async (tenant: Tenant) => {
    const confirmed = window.confirm(
      `Supprimer la fiche de ${tenant.firstName} ${tenant.lastName} ? L'historique des baux est conservé.`,
    );
    if (!confirmed) return;
    try {
      await deleteTenant(tenant.id);
      setSelectedTenant(null);
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de supprimer ce locataire.'));
    }
  };

  return (
    <div className="tenants-container ui-page">
      <div className="ui-page-head">
        <p className="ui-page-intro">
          Vos locataires, leurs coordonnées, leur bail en cours et l’historique de leurs baux.
        </p>
        <div className="ui-page-actions">
          <button type="button" className="ui-btn ui-btn-primary" onClick={handleOpenCreate}>
            <Icon name="plus" size={18} />
            Ajouter un locataire
          </button>
        </div>
      </div>

      {error && (
        <p className="ui-alert" role="alert">
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}

      <div className="tenants-split-layout">
        {/* Left pane: Search + List */}
        <div className="tenants-list-pane">
          <div className="ui-search tenant-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Rechercher un locataire ou un bien"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Rechercher un locataire"
            />
            {searchInput && (
              <button
                type="button"
                className="ui-search-clear"
                onClick={() => setSearchInput('')}
                aria-label="Effacer la recherche"
              >
                <Icon name="close" size={16} />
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
                <span className="empty-state-icon">
                  <Icon name="users" size={16} />
                </span>
                <h3>Aucun locataire trouvé</h3>
                <p>
                  {searchInput
                    ? 'Modifiez vos critères de recherche pour trouver un occupant.'
                    : 'Ajoutez votre premier locataire pour pouvoir lui assigner un bail.'}
                </p>
                {searchInput && (
                  <button className="reset-filters-btn" onClick={() => setSearchInput('')}>
                    Réinitialiser la recherche
                  </button>
                )}
              </div>
            ) : (
              <div className="tenant-cards-list">
                {tenants.map((tenant) => (
                  <button
                    type="button"
                    key={tenant.id}
                    className={`tenant-card ${selectedTenant?.id === tenant.id ? 'tenant-card--active' : ''}`}
                    onClick={() => setSelectedTenant(tenant)}
                    aria-pressed={selectedTenant?.id === tenant.id}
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
                        <span className={`ui-badge ${getStatusClass(tenant.status)}`}>
                          {getStatusLabel(tenant.status)}
                        </span>
                      </div>
                      <span className="tenant-card-email">{tenant.email}</span>
                      <span className="tenant-card-property">
                        {tenant.activeLease ? (
                          <>
                            <Icon name="home" size={16} /> {tenant.activeLease.propertyName}
                          </>
                        ) : (
                          <span className="no-active-lease">Pas de bail actif</span>
                        )}
                      </span>
                    </div>
                  </button>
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
                  <span className={`ui-badge ${getStatusClass(selectedTenant.status)}`}>
                    {getStatusLabel(selectedTenant.status)}
                  </span>
                </div>
                <div className="profile-actions">
                  <button
                    type="button"
                    className="btn-profile-action"
                    onClick={() => handleOpenEdit(selectedTenant)}
                  >
                    <Icon name="pencil" size={16} /> Modifier
                  </button>
                  <button
                    type="button"
                    className="btn-profile-action btn-profile-action--danger"
                    onClick={() => void handleDelete(selectedTenant)}
                    disabled={selectedTenant.status === 'active'}
                    title={
                      selectedTenant.status === 'active'
                        ? 'Résiliez le bail en cours avant de supprimer ce locataire'
                        : undefined
                    }
                  >
                    <Icon name="trash" size={16} /> Supprimer
                  </button>
                </div>
              </div>

              {/* Profile Body Sections */}
              <div className="profile-body-sections">
                {/* Contact information */}
                <div className="profile-section">
                  <h3 className="profile-section-title">Coordonnées</h3>
                  <div className="contact-details-grid">
                    <div className="contact-detail-item">
                      <span className="contact-label">Email</span>
                      <a
                        href={`mailto:${selectedTenant.email}`}
                        className="contact-value link-email"
                      >
                        <Icon name="mail" size={16} /> {selectedTenant.email}
                      </a>
                    </div>
                    <div className="contact-detail-item">
                      <span className="contact-label">Téléphone</span>
                      {selectedTenant.phone ? (
                        <a
                          href={`tel:${selectedTenant.phone}`}
                          className="contact-value link-phone"
                        >
                          <Icon name="phone" size={16} /> {selectedTenant.phone}
                        </a>
                      ) : (
                        <span className="contact-value">Non renseigné</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Active Lease details */}
                <div className="profile-section">
                  <h3 className="profile-section-title">Bail en cours</h3>
                  {selectedTenant.activeLease ? (
                    <div className="active-lease-card">
                      <div className="lease-property-title">
                        <h4>{selectedTenant.activeLease.propertyName}</h4>
                        <p className="lease-property-address">
                          <Icon name="pin" size={16} /> {selectedTenant.activeLease.propertyAddress}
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
                      <button
                        type="button"
                        className="btn-terminate-lease"
                        onClick={() => setIsTerminateOpen(true)}
                      >
                        Résilier le bail
                      </button>
                    </div>
                  ) : (
                    <div className="no-active-lease-banner">
                      <span className="no-lease-icon">
                        <Icon name="doc" size={16} />
                      </span>
                      <p>Ce locataire n'a pas de bail actif en cours.</p>
                      <button
                        type="button"
                        className="btn-assign-lease"
                        onClick={() => handleOpenLeaseForm(selectedTenant.id)}
                      >
                        <Icon name="key" size={16} /> Assigner un bail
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
                        <div key={lease.leaseId ?? index} className="previous-lease-item">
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
                            <Icon name="eye" size={22} />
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
              <span className="placeholder-icon">
                <Icon name="users" size={16} />
              </span>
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
      <TenantForm
        isOpen={isTenantFormOpen}
        onClose={() => setIsTenantFormOpen(false)}
        onSaved={handleTenantSaved}
        tenant={editedTenant}
      />
      <TerminateLeaseModal
        isOpen={isTerminateOpen}
        onClose={() => setIsTerminateOpen(false)}
        onTerminated={handleLeaseSaved}
        tenantName={selectedTenant ? `${selectedTenant.firstName} ${selectedTenant.lastName}` : ''}
        lease={selectedTenant?.activeLease ?? null}
      />
    </div>
  );
}
