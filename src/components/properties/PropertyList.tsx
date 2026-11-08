import { useState, useEffect, useRef } from 'react';
import {
  fetchProperties,
  createProperty,
  updateProperty,
  deleteProperty,
  fetchProperty,
} from '../../services/propertyService';
import type { Property, PropertyStatus } from '../../types/property';
import PropertyForm from './PropertyForm';
import PropertyDetail from './PropertyDetail';
import LeaseForm from './LeaseForm';
import L from 'leaflet';
import { getApiErrorMessage } from '../../services/apiError';
import './PropertyList.css';

interface PropertyListProps {
  presetStatus?: 'all' | 'libre' | 'occupé' | 'travaux';
  onClearPresetStatus?: () => void;
  presetPropertyId?: string;
  onClearPresetPropertyId?: () => void;
}

// ── Skeleton Loader for Property Card ───────────────────────────────
function SkeletonCard() {
  return (
    <div className="property-skeleton-card" aria-hidden="true">
      <div className="property-skeleton-img" />
      <div className="property-skeleton-body">
        <div className="property-skeleton-badge" />
        <div className="property-skeleton-title" />
        <div className="property-skeleton-text" />
        <div className="property-skeleton-footer" />
      </div>
    </div>
  );
}

export default function PropertyList({
  presetStatus,
  onClearPresetStatus,
  presetPropertyId,
  onClearPresetPropertyId,
}: PropertyListProps) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  const [totalPages, setTotalPages] = useState(1);

  // Filters, search & sorting
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PropertyStatus | 'all'>('all');
  const [sortOption, setSortOption] = useState<string>('addedDate-desc');
  const [refreshKey, setRefreshKey] = useState(0);

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formProperty, setFormProperty] = useState<Property | null>(null);

  // Lease Form states
  const [isLeaseFormOpen, setIsLeaseFormOpen] = useState(false);
  const [leaseFormPropertyId, setLeaseFormPropertyId] = useState<string | undefined>(undefined);

  // Selected property for detail view (drawer/panel)
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');

  // View switch: Grid vs Map
  const [displayMode, setDisplayMode] = useState<'grid' | 'map'>('grid');

  // Leaflet references
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Handle external presets from dashboard
  useEffect(() => {
    if (presetStatus) {
      setStatus(presetStatus);
      setPage(1);
      setViewMode('list');
      if (onClearPresetStatus) {
        onClearPresetStatus();
      }
    }
  }, [presetStatus, onClearPresetStatus]);

  // Handle external property selection (e.g. from tenants tab)
  useEffect(() => {
    if (presetPropertyId) {
      const loadPresetProperty = async () => {
        setLoading(true);
        const data = await fetchProperties({
          page: 1,
          limit: 100, // Load enough elements to locate the target property
        });
        const matched = data.properties.find((p) => p.id === presetPropertyId);
        if (matched) {
          setSelectedProperty(matched);
          setViewMode('detail');
        }
        if (onClearPresetPropertyId) {
          onClearPresetPropertyId();
        }
        setLoading(false);
      };
      loadPresetProperty();
    }
  }, [presetPropertyId, onClearPresetPropertyId]);

  // Reset page when status or sorting changes
  const handleStatusChange = (newStatus: PropertyStatus | 'all') => {
    setStatus(newStatus);
    setPage(1);
  };

  const handleSortChange = (newSort: string) => {
    setSortOption(newSort);
    setPage(1);
  };

  // Fetch properties
  useEffect(() => {
    const loadProperties = async () => {
      setLoading(true);
      const [sortBy, sortOrder] = sortOption.split('-') as [
        'addedDate' | 'monthlyRent',
        'asc' | 'desc',
      ];

      const data = await fetchProperties({
        page,
        limit: displayMode === 'map' ? 1000 : limit,
        search,
        status,
        sortBy,
        sortOrder,
      });

      setProperties(data.properties);
      setTotal(data.total);
      setTotalPages(data.totalPages);

      // Keep selected property updated if it exists in the fetched list
      if (selectedProperty) {
        const updated = data.properties.find((p) => p.id === selectedProperty.id);
        if (updated) {
          setSelectedProperty(updated);
        }
      }

      setLoading(false);
    };

    loadProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, search, status, sortOption, refreshKey, displayMode]);

  // Initialize map and markers when displayMode === 'map'
  useEffect(() => {
    if (displayMode !== 'map' || loading) {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      return;
    }

    const mapContainer = document.getElementById('property-map');
    if (!mapContainer) return;

    if (!mapRef.current) {
      // Overwrite Leaflet default icon paths to unpkg CDN to avoid Vite build resolution issues
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      // Initialize map
      mapRef.current = L.map('property-map').setView([46.2276, 2.2137], 6);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(mapRef.current);
    }

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    const bounds: L.LatLngTuple[] = [];

    properties.forEach((property) => {
      if (property.coordinates) {
        const { lat, lng } = property.coordinates;
        const marker = L.marker([lat, lng]).addTo(mapRef.current!);

        const statusLabel = getStatusLabel(property.status);
        const statusClass = getStatusBadgeClass(property.status);

        const popupContent = `
          <div class="map-popup-card">
            <h4 class="map-popup-title">${property.name}</h4>
            <p class="map-popup-address">${property.address}</p>
            <div class="map-popup-details">
              <span class="map-popup-badge ${statusClass}">${statusLabel}</span>
              <span class="map-popup-price">${formatCurrency(property.monthlyRent)}/mois</span>
            </div>
            <button class="map-popup-btn" data-id="${property.id}">Voir la fiche</button>
          </div>
        `;

        marker.bindPopup(popupContent);

        marker.on('popupopen', () => {
          const btn = document.querySelector(`.map-popup-btn[data-id="${property.id}"]`);
          if (btn) {
            btn.addEventListener('click', () => {
              setSelectedProperty(property);
              setViewMode('detail');
            });
          }
        });

        markersRef.current.push(marker);
        bounds.push([lat, lng]);
      }
    });

    if (bounds.length > 0 && mapRef.current) {
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    }

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [displayMode, loading, properties]);

  // Cleanup map instance on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const handleOpenCreateForm = () => {
    setFormProperty(null);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = () => {
    if (selectedProperty) {
      setFormProperty(selectedProperty);
      setIsFormOpen(true);
    }
  };

  /** Création ou modification ; le formulaire envoie ensuite les fichiers. */
  const handleSaveProperty = (propData: Property): Promise<Property> =>
    propData.id ? updateProperty(propData.id, propData) : createProperty(propData);

  const handlePropertySaved = (saved: Property) => {
    setIsFormOpen(false);
    setSelectedProperty(saved);
    setViewMode('detail');
    setRefreshKey((prev) => prev + 1);
  };

  const handleOpenLeaseForm = (propertyId?: string) => {
    setLeaseFormPropertyId(propertyId);
    setIsLeaseFormOpen(true);
  };

  const handleLeaseSaved = () => {
    setRefreshKey((prev) => prev + 1);
    // Le bien affiché passe « occupé » : on recharge sa fiche.
    if (selectedProperty) {
      fetchProperty(selectedProperty.id)
        .then(setSelectedProperty)
        .catch(() => undefined);
    }
  };

  const handleDeleteProperty = async () => {
    if (!selectedProperty) return;
    const confirmDelete = window.confirm(
      `Êtes-vous sûr de vouloir supprimer le bien "${selectedProperty.name}" ?`,
    );
    if (confirmDelete) {
      try {
        setLoading(true);
        await deleteProperty(selectedProperty.id);
        setSelectedProperty(null);
        setViewMode('list');
        setRefreshKey((prev) => prev + 1);
      } catch (err) {
        alert(getApiErrorMessage(err, 'Une erreur est survenue lors de la suppression.'));
      } finally {
        setLoading(false);
      }
    }
  };

  const getStatusBadgeClass = (statusVal: PropertyStatus) => {
    switch (statusVal) {
      case 'libre':
        return 'property-badge--success';
      case 'occupé':
        return 'property-badge--brand';
      case 'travaux':
        return 'property-badge--warning';
      default:
        return '';
    }
  };

  const getStatusLabel = (statusVal: PropertyStatus) => {
    switch (statusVal) {
      case 'libre':
        return 'Libre';
      case 'occupé':
        return 'Occupé';
      case 'travaux':
        return 'En travaux';
      default:
        return '';
    }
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

  return (
    <div className="property-list-page">
      {viewMode === 'list' ? (
        <>
          {/* ── Page Header ─────────────────────────────────────────── */}
          <div className="property-page-header">
            <div>
              <h2 className="property-page-title">Biens Immobiliers</h2>
              <p className="property-page-subtitle">
                Gérez votre patrimoine, suivez le statut de location et accédez aux contrats.
              </p>
            </div>
            <div>
              <button className="new-property-btn" onClick={handleOpenCreateForm}>
                + Ajouter un bien
              </button>
            </div>
          </div>

          {/* ── Search & Filter Controls ────────────────────────────── */}
          <div className="property-controls-bar">
            {/* Search */}
            <div className="property-search-wrapper">
              <svg
                className="property-search-icon"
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
                className="property-search-input"
                placeholder="Rechercher par adresse ou nom..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Rechercher un bien"
              />
              {searchInput && (
                <button
                  className="property-search-clear"
                  onClick={() => setSearchInput('')}
                  aria-label="Effacer la recherche"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Status filters */}
            <div className="property-status-filters" role="group" aria-label="Filtrer par statut">
              <button
                className={`filter-pill ${status === 'all' ? 'filter-pill--active' : ''}`}
                onClick={() => handleStatusChange('all')}
              >
                Tous
              </button>
              <button
                className={`filter-pill ${status === 'libre' ? 'filter-pill--active' : ''}`}
                onClick={() => handleStatusChange('libre')}
              >
                <span className="pill-dot pill-dot--success" />
                Libres
              </button>
              <button
                className={`filter-pill ${status === 'occupé' ? 'filter-pill--active' : ''}`}
                onClick={() => handleStatusChange('occupé')}
              >
                <span className="pill-dot pill-dot--brand" />
                Occupés
              </button>
              <button
                className={`filter-pill ${status === 'travaux' ? 'filter-pill--active' : ''}`}
                onClick={() => handleStatusChange('travaux')}
              >
                <span className="pill-dot pill-dot--warning" />
                En travaux
              </button>
            </div>

            {/* Display switch: Grid / Map */}
            <div className="property-view-toggle" role="group" aria-label="Mode d'affichage">
              <button
                type="button"
                className={`toggle-btn ${displayMode === 'grid' ? 'toggle-btn--active' : ''}`}
                onClick={() => setDisplayMode('grid')}
                aria-label="Vue Grille"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                </svg>
                <span>Grille</span>
              </button>
              <button
                type="button"
                className={`toggle-btn ${displayMode === 'map' ? 'toggle-btn--active' : ''}`}
                onClick={() => setDisplayMode('map')}
                aria-label="Vue Carte"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
                  <line x1="8" y1="2" x2="8" y2="18" />
                  <line x1="16" y1="6" x2="16" y2="22" />
                </svg>
                <span>Carte</span>
              </button>
            </div>

            {/* Sort */}
            <div className="property-sort-wrapper">
              <label htmlFor="property-sort-select" className="property-sort-label">
                Trier par
              </label>
              <select
                id="property-sort-select"
                className="property-sort-select"
                value={sortOption}
                onChange={(e) => handleSortChange(e.target.value)}
              >
                <option value="addedDate-desc">Plus récents d'abord</option>
                <option value="addedDate-asc">Plus anciens d'abord</option>
                <option value="monthlyRent-asc">Loyer : croissant</option>
                <option value="monthlyRent-desc">Loyer : décroissant</option>
              </select>
            </div>
          </div>

          {/* ── View Render ─────────────────────────────────────────── */}
          {displayMode === 'grid' ? (
            <>
              <div className="property-cards-container">
                {loading ? (
                  <div
                    className="property-cards-grid"
                    aria-busy="true"
                    aria-label="Chargement des biens"
                  >
                    {[1, 2, 3].map((i) => (
                      <SkeletonCard key={i} />
                    ))}
                  </div>
                ) : properties.length === 0 ? (
                  <div className="property-empty-state">
                    <span className="empty-state-icon">🏢</span>
                    <h3>Aucun bien trouvé</h3>
                    <p>
                      Essayez de modifier vos filtres ou termes de recherche pour trouver ce que
                      vous cherchez.
                    </p>
                    <button
                      className="empty-state-btn"
                      onClick={() => {
                        setSearchInput('');
                        setStatus('all');
                      }}
                    >
                      Réinitialiser les filtres
                    </button>
                  </div>
                ) : (
                  <div className="property-cards-grid">
                    {properties.map((property) => (
                      <div
                        key={property.id}
                        className={`property-card ${selectedProperty?.id === property.id ? 'property-card--active' : ''}`}
                        onClick={() => {
                          setSelectedProperty(property);
                          setViewMode('detail');
                        }}
                      >
                        <div className="property-card-icon-wrapper">🏢</div>
                        <div className="property-card-body">
                          <div className="property-card-header">
                            <span
                              className={`property-badge ${getStatusBadgeClass(property.status)}`}
                            >
                              {getStatusLabel(property.status)}
                            </span>
                            <span className="property-card-date">
                              {formatDate(property.addedDate)}
                            </span>
                          </div>
                          <h3 className="property-card-name">{property.name}</h3>
                          <p className="property-card-address">{property.address}</p>
                          <div className="property-card-footer">
                            <div className="property-card-price">
                              <span className="price-value">
                                {formatCurrency(property.monthlyRent)}
                              </span>
                              <span className="price-unit">/ mois</span>
                            </div>
                            <span className="property-card-arrow" aria-hidden="true">
                              →
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="property-pagination" aria-label="Pagination">
                  <span className="pagination-info">
                    Affichage de <strong>{Math.min((page - 1) * limit + 1, total)}</strong> à{' '}
                    <strong>{Math.min(page * limit, total)}</strong> sur <strong>{total}</strong>{' '}
                    biens
                  </span>
                  <div className="pagination-buttons">
                    <button
                      className="pagination-btn"
                      disabled={page === 1 || loading}
                      onClick={() => handlePageChange(page - 1)}
                      aria-label="Page précédente"
                    >
                      ‹ Précédent
                    </button>
                    {[...Array(totalPages)].map((_, idx) => {
                      const pageNum = idx + 1;
                      return (
                        <button
                          key={pageNum}
                          className={`pagination-btn-number ${page === pageNum ? 'pagination-btn-number--active' : ''}`}
                          disabled={loading}
                          onClick={() => handlePageChange(pageNum)}
                          aria-label={`Aller à la page ${pageNum}`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    <button
                      className="pagination-btn"
                      disabled={page === totalPages || loading}
                      onClick={() => handlePageChange(page + 1)}
                      aria-label="Page suivante"
                    >
                      Suivant ›
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="property-map-wrapper">
              {loading && properties.length === 0 ? (
                <div
                  className="property-map-loading"
                  aria-busy="true"
                  aria-label="Chargement de la carte"
                >
                  <div className="map-spinner" />
                  <p>Chargement de la carte et des biens...</p>
                </div>
              ) : properties.length === 0 ? (
                <div className="property-empty-state">
                  <span className="empty-state-icon">🏢</span>
                  <h3>Aucun bien trouvé pour la carte</h3>
                  <p>
                    Essayez de modifier vos filtres ou termes de recherche pour afficher les biens
                    sur la carte.
                  </p>
                  <button
                    className="empty-state-btn"
                    onClick={() => {
                      setSearchInput('');
                      setStatus('all');
                    }}
                  >
                    Réinitialiser les filtres
                  </button>
                </div>
              ) : null}
              <div
                id="property-map"
                className="property-map-container"
                style={{ display: properties.length > 0 ? 'block' : 'none' }}
              />
            </div>
          )}
        </>
      ) : (
        <div className="property-detail-full-page animate-fade-in-tab">
          <button
            className="back-to-list-btn"
            onClick={() => {
              setSelectedProperty(null);
              setViewMode('list');
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ marginRight: '8px' }}
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Retour à la liste des biens
          </button>
          {selectedProperty && (
            <PropertyDetail
              property={selectedProperty}
              onClose={() => {
                setSelectedProperty(null);
                setViewMode('list');
              }}
              onEdit={handleOpenEditForm}
              onDelete={handleDeleteProperty}
              onRentOut={() => handleOpenLeaseForm(selectedProperty.id)}
              onPropertyChange={(updated) => {
                setSelectedProperty(updated);
                setRefreshKey((prev) => prev + 1);
              }}
            />
          )}
        </div>
      )}
      <PropertyForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          // Un envoi interrompu a pu enregistrer le bien : la liste est relue.
          setRefreshKey((prev) => prev + 1);
        }}
        onSave={handleSaveProperty}
        onSaved={handlePropertySaved}
        property={formProperty}
      />
      <LeaseForm
        isOpen={isLeaseFormOpen}
        onClose={() => {
          setIsLeaseFormOpen(false);
          setLeaseFormPropertyId(undefined);
        }}
        onSave={handleLeaseSaved}
        preselectedPropertyId={leaseFormPropertyId}
      />
    </div>
  );
}
