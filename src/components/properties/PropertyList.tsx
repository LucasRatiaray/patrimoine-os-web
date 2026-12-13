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
import { PropertyCover } from './PropertyCover';
import { Icon } from '../ui/Icon';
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
    <div className="pl-card pl-card-skeleton" aria-hidden="true">
      <div className="pl-card-cover ui-skeleton" />
      <div className="pl-card-body">
        <div className="ui-skeleton" style={{ width: 80, height: 24 }} />
        <div className="ui-skeleton" style={{ width: '70%', height: 20 }} />
        <div className="ui-skeleton" style={{ width: '90%', height: 14 }} />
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

  const STATUS_BADGE: Record<PropertyStatus, string> = {
    libre: 'ui-badge-ok',
    occupé: 'ui-badge-brand',
    travaux: 'ui-badge-warn',
  };

  const statusChips: { value: 'all' | PropertyStatus; label: string; dot?: string }[] = [
    { value: 'all', label: 'Tous' },
    { value: 'libre', label: 'Libres', dot: 'ok' },
    { value: 'occupé', label: 'Occupés', dot: 'brand' },
    { value: 'travaux', label: 'En travaux', dot: 'warn' },
  ];

  const resetFilters = () => {
    setSearchInput('');
    setStatus('all');
  };

  const emptyState = (title: string, text: string) => (
    <div className="ui-empty">
      <span className="ui-empty-icon">
        <Icon name="building" size={24} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      <button type="button" className="ui-btn ui-btn-secondary" onClick={resetFilters}>
        Réinitialiser les filtres
      </button>
    </div>
  );

  return (
    <div className="property-list-page ui-page">
      {viewMode === 'list' ? (
        <>
          <div className="ui-page-head">
            <p className="ui-page-intro">
              {total > 0 ? (
                <>
                  <strong>
                    {total} bien{total > 1 ? 's' : ''}
                  </strong>{' '}
                  · suivez leur statut, leurs baux, leurs photos et leurs documents.
                </>
              ) : (
                'Ajoutez vos biens pour suivre leur statut, leurs baux et leurs documents.'
              )}
            </p>
            <div className="ui-page-actions">
              <button
                type="button"
                className="ui-btn ui-btn-primary"
                onClick={handleOpenCreateForm}
              >
                <Icon name="plus" size={18} />
                Ajouter un bien
              </button>
            </div>
          </div>

          <div className="ui-toolbar">
            <div className="ui-search">
              <Icon name="search" size={18} />
              <input
                type="search"
                placeholder="Rechercher par nom ou adresse"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Rechercher un bien"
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

            <div className="ui-chips" role="group" aria-label="Filtrer par statut">
              {statusChips.map((chip) => (
                <button
                  key={chip.value}
                  type="button"
                  className="ui-chip"
                  aria-pressed={status === chip.value}
                  onClick={() => handleStatusChange(chip.value)}
                >
                  {chip.dot && (
                    <span className={`ui-chip-dot ui-chip-dot-${chip.dot}`} aria-hidden="true" />
                  )}
                  {chip.label}
                </button>
              ))}
            </div>

            <label className="ui-field-inline">
              Trier
              <select
                className="ui-select"
                value={sortOption}
                onChange={(e) => handleSortChange(e.target.value)}
              >
                <option value="addedDate-desc">Plus récents d'abord</option>
                <option value="addedDate-asc">Plus anciens d'abord</option>
                <option value="monthlyRent-asc">Loyer croissant</option>
                <option value="monthlyRent-desc">Loyer décroissant</option>
              </select>
            </label>

            <div className="ui-segmented" role="group" aria-label="Mode d'affichage">
              <button
                type="button"
                aria-pressed={displayMode === 'grid'}
                onClick={() => setDisplayMode('grid')}
              >
                <Icon name="grid" size={16} />
                Grille
              </button>
              <button
                type="button"
                aria-pressed={displayMode === 'map'}
                onClick={() => setDisplayMode('map')}
              >
                <Icon name="map" size={16} />
                Carte
              </button>
            </div>
          </div>

          <h2 className="sr-only">Vos biens</h2>

          {displayMode === 'grid' ? (
            <>
              {loading ? (
                <div className="pl-grid" aria-busy="true" aria-label="Chargement des biens">
                  {[1, 2, 3].map((i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              ) : properties.length === 0 ? (
                emptyState(
                  'Aucun bien trouvé',
                  'Modifiez vos filtres ou votre recherche, ou ajoutez un nouveau bien.',
                )
              ) : (
                <ul className="pl-grid">
                  {properties.map((property) => (
                    <li key={property.id}>
                      <article
                        className={`pl-card ${selectedProperty?.id === property.id ? 'is-active' : ''}`}
                      >
                        <PropertyCover property={property} className="pl-card-cover" />
                        <div className="pl-card-body">
                          <div className="pl-card-top">
                            <span className={`ui-badge ${STATUS_BADGE[property.status]}`}>
                              {getStatusLabel(property.status)}
                            </span>
                            {property.listed && property.status === 'libre' && (
                              <span className="ui-badge ui-badge-info">Annonce publiée</span>
                            )}
                          </div>
                          <h3 className="pl-card-name">
                            <button
                              type="button"
                              className="ui-stretched-link"
                              onClick={() => {
                                setSelectedProperty(property);
                                setViewMode('detail');
                              }}
                            >
                              {property.name}
                            </button>
                          </h3>
                          <p className="pl-card-address">{property.address}</p>
                          <div className="pl-card-foot">
                            <span className="pl-card-price num">
                              {formatCurrency(property.monthlyRent)}
                              <small> / mois</small>
                            </span>
                            <span className="pl-card-date">
                              Ajouté le {formatDate(property.addedDate)}
                            </span>
                          </div>
                        </div>
                      </article>
                    </li>
                  ))}
                </ul>
              )}

              {totalPages > 1 && (
                <nav className="ui-pagination" aria-label="Pagination des biens">
                  <span>
                    <strong>{Math.min((page - 1) * limit + 1, total)}</strong> à{' '}
                    <strong>{Math.min(page * limit, total)}</strong> sur <strong>{total}</strong>{' '}
                    biens
                  </span>
                  <div className="ui-pagination-pages">
                    <button
                      type="button"
                      className="ui-page-btn"
                      disabled={page === 1 || loading}
                      onClick={() => handlePageChange(page - 1)}
                    >
                      Précédent
                    </button>
                    {[...Array(totalPages)].map((_, idx) => {
                      const pageNum = idx + 1;
                      return (
                        <button
                          type="button"
                          key={pageNum}
                          className="ui-page-btn"
                          aria-current={page === pageNum ? 'page' : undefined}
                          disabled={loading}
                          onClick={() => handlePageChange(pageNum)}
                          aria-label={`Page ${pageNum}`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className="ui-page-btn"
                      disabled={page === totalPages || loading}
                      onClick={() => handlePageChange(page + 1)}
                    >
                      Suivant
                    </button>
                  </div>
                </nav>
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
                  <p>Chargement de la carte et des biens…</p>
                </div>
              ) : properties.length === 0 ? (
                emptyState(
                  'Aucun bien à afficher sur la carte',
                  'Modifiez vos filtres ou votre recherche pour afficher des biens.',
                )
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
        <div className="pl-detail">
          <button
            type="button"
            className="ui-btn ui-btn-ghost pl-back"
            onClick={() => {
              setSelectedProperty(null);
              setViewMode('list');
            }}
          >
            <Icon name="arrowRight" size={18} className="pl-back-icon" />
            Retour aux biens
          </button>
          <div className="property-detail-full-page animate-fade-in-tab">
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
