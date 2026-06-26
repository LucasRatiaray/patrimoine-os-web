import React, { useState, useEffect, useRef } from 'react';
import type { Property, PropertyStatus, ComparisonPhoto } from '../../types/property';
import { updateProperty } from '../../services/propertyService';
import ComparisonUploadForm from './ComparisonUploadForm';
import './PropertyDetail.css';

interface PropertyDetailProps {
  property: Property;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRentOut?: () => void;
}

type TabType = 'infos' | 'photos' | 'docs' | 'history';

const EVENT_ICON: Record<string, string> = {
  tenant: '👤',
  repair: '🛠️',
  incident: '🔧',
};

export default function PropertyDetail({
  property,
  onClose,
  onEdit,
  onDelete,
  onRentOut,
}: PropertyDetailProps) {
  const [activeTab, setActiveTab] = useState<TabType>('infos');
  const [mainPhoto, setMainPhoto] = useState<string>('');
  const [photoSubTab, setPhotoSubTab] = useState<'general' | 'comparisons'>('general');
  const [localComparisons, setLocalComparisons] = useState<ComparisonPhoto[]>([]);
  const [selectedComparison, setSelectedComparison] = useState<ComparisonPhoto | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const [localDocuments, setLocalDocuments] = useState<any[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState<
    Array<{ id: string; name: string; size: string; progress: number }>
  >([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    name: string;
    type: 'pdf' | 'image';
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalComparisons(property.comparisons || []);
    setLocalDocuments(property.documents || []);
  }, [property]);

  const handleSaveComparison = async (compData: Omit<ComparisonPhoto, 'id'>) => {
    const newComp: ComparisonPhoto = {
      ...compData,
      id: `comp-${Date.now()}`,
    };
    const updatedList = [...localComparisons, newComp];
    setLocalComparisons(updatedList);
    setIsUploadOpen(false);

    try {
      await updateProperty(property.id, { comparisons: updatedList });
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileUpload = (files: FileList) => {
    const acceptedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
    const maxSizeBytes = 5 * 1024 * 1024; // 5 MB

    Array.from(files).forEach((file) => {
      if (!acceptedTypes.includes(file.type)) {
        alert(
          `Le fichier "${file.name}" n'est pas un format accepté. Seuls les PDF et les images (PNG, JPG) sont autorisés.`,
        );
        return;
      }
      if (file.size > maxSizeBytes) {
        alert(`Le fichier "${file.name}" dépasse la taille limite de 5 Mo.`);
        return;
      }

      const uploadId = `upload-${Date.now()}-${Math.random()}`;
      const sizeStr = (file.size / (1024 * 1024)).toFixed(1) + ' MB';

      const newUpload = {
        id: uploadId,
        name: file.name,
        size: sizeStr,
        progress: 0,
      };

      setUploadingFiles((prev) => [...prev, newUpload]);

      let progress = 0;
      const interval = setInterval(async () => {
        progress += 10;
        setUploadingFiles((prev) =>
          prev.map((up) => (up.id === uploadId ? { ...up, progress } : up)),
        );

        if (progress >= 100) {
          clearInterval(interval);

          const url = URL.createObjectURL(file);
          const newDoc = {
            id: `doc-${Date.now()}-${Math.random()}`,
            name: file.name,
            size: sizeStr,
            addedDate: new Date().toISOString().split('T')[0],
            url: url,
          };

          setUploadingFiles((prev) => prev.filter((up) => up.id !== uploadId));
          setLocalDocuments((prev) => {
            const updated = [...prev, newDoc];
            updateProperty(property.id, { documents: updated }).catch(console.error);
            return updated;
          });
        }
      }, 150);
    });
  };

  const handleDeleteDoc = async (docId: string) => {
    const confirmDelete = window.confirm('Êtes-vous sûr de vouloir supprimer ce document ?');
    if (!confirmDelete) return;

    const updated = localDocuments.filter((d) => d.id !== docId);
    setLocalDocuments(updated);
    try {
      await updateProperty(property.id, { documents: updated });
    } catch (e) {
      console.error(e);
    }
  };

  const handlePreviewDoc = (doc: { name: string; url?: string }) => {
    let docUrl = doc.url;
    if (!docUrl) {
      const isPdf = doc.name.toLowerCase().endsWith('.pdf');
      docUrl = isPdf
        ? 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
        : 'https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=800&q=80';
    }
    const isPdf = doc.name.toLowerCase().endsWith('.pdf');
    setPreviewDoc({
      url: docUrl,
      name: doc.name,
      type: isPdf ? 'pdf' : 'image',
    });
  };

  // Reset tab to 'infos' and initialize main photo when property changes
  useEffect(() => {
    setActiveTab('infos');
    const defaultPhoto =
      property.photos && property.photos.length > 0
        ? property.photos[0]
        : property.imageUrl ||
          'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=600&q=80';
    setMainPhoto(defaultPhoto);
  }, [property]);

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

  const handleDownloadDoc = (docName: string) => {
    alert(`Téléchargement du document "${docName}" lancé.`);
  };

  // 1. Info tab component
  const renderInfosTab = () => (
    <div className="tab-pane-content pane-infos animate-fade-in-tab">
      {/* Quick Specs Grid */}
      <div className="detail-specs-grid">
        <div className="spec-item">
          <span className="spec-label">LOYER MENSUEL</span>
          <span className="spec-value">{formatCurrency(property.monthlyRent)}</span>
        </div>
        <div className="spec-item">
          <span className="spec-label">CHARGES</span>
          <span className="spec-value">{formatCurrency(property.charges)} / mois</span>
        </div>
        <div className="spec-item">
          <span className="spec-label">DÉPÔT DE GARANTIE</span>
          <span className="spec-value">{formatCurrency(property.deposit)}</span>
        </div>
        <div className="spec-item">
          <span className="spec-label">DIAGNOSTIC (DPE)</span>
          <span className="spec-value spec-value--dpe">{property.dpe}</span>
        </div>
      </div>

      {/* Description */}
      <div className="detail-section">
        <h3 className="detail-section-title">Description & Aperçu</h3>
        <p className="detail-description">{property.description}</p>
      </div>

      {/* Tenant Contract Info */}
      {property.status === 'occupé' && (
        <div className="detail-section detail-section--contract">
          <h3 className="detail-section-title">Contrat de Location</h3>
          <div className="tenant-info-card">
            <div className="tenant-info-row">
              <span className="info-label">Locataire principal</span>
              <span className="info-value">👤 {property.tenantName}</span>
            </div>
            <div className="tenant-info-row">
              <span className="info-label">Début du bail</span>
              <span className="info-value">
                📅 {property.leaseStart ? formatDate(property.leaseStart) : 'N/C'}
              </span>
            </div>
            <div className="tenant-info-row">
              <span className="info-label">Durée du bail</span>
              <span className="info-value">⏱️ {property.leaseDuration}</span>
            </div>
          </div>
        </div>
      )}

      {/* Lease Creation Section */}
      {property.status === 'libre' && onRentOut && (
        <div className="detail-section detail-section--contract">
          <h3 className="detail-section-title">Contrat de Location</h3>
          <div className="rent-out-prompt-card">
            <p className="rent-out-prompt-text">
              Ce bien immobilier est actuellement vacant. Vous pouvez enregistrer un nouveau contrat de bail pour y affecter un locataire.
            </p>
            <button
              type="button"
              className="btn-rent-out-property"
              onClick={onRentOut}
            >
              🔑 Mettre en location (Créer un bail)
            </button>
          </div>
        </div>
      )}

      {/* AI Advisor widget */}
      <div className="detail-ai-advisor">
        <div className="ai-advisor-icon">🤖</div>
        <div>
          <h4 className="ai-advisor-title">Patrimoine Advisor (IA)</h4>
          <p className="ai-advisor-text">
            Rendement brut estimé :{' '}
            <strong>
              {(((property.monthlyRent * 12) / (property.monthlyRent * 180)) * 100).toFixed(1)}%
            </strong>
            . Cet actif affiche de bonnes performances thermiques (DPE {property.dpe.charAt(0)}).
            Les charges de copropriété sont conformes aux moyennes du quartier.
          </p>
        </div>
      </div>
    </div>
  );

  // 2. Photos tab component
  const renderPhotosTab = () => {
    const photosList = property.photos || [];

    return (
      <div className="tab-pane-content pane-photos animate-fade-in-tab">
        {/* Photo Sub Navigation */}
        <div className="photo-sub-nav">
          <button
            className={`sub-nav-pill ${photoSubTab === 'general' ? 'sub-nav-pill--active' : ''}`}
            onClick={() => setPhotoSubTab('general')}
            type="button"
          >
            Photos Générales
          </button>
          <button
            className={`sub-nav-pill ${photoSubTab === 'comparisons' ? 'sub-nav-pill--active' : ''}`}
            onClick={() => setPhotoSubTab('comparisons')}
            type="button"
          >
            Comparatif Travaux ({localComparisons.length})
          </button>
        </div>

        {photoSubTab === 'general' ? (
          photosList.length === 0 ? (
            <div className="tab-pane-empty">
              <span className="empty-pane-icon">🖼️</span>
              <h3>Aucune photo disponible</h3>
              <p>Ajoutez des images du bien depuis l'outil d'édition pour remplir la galerie.</p>
            </div>
          ) : (
            <>
              <div className="gallery-main-container">
                <img
                  src={mainPhoto}
                  alt={`${property.name} - Vue principale`}
                  className="gallery-main-img"
                />
              </div>
              <div className="gallery-thumbnails-grid">
                {photosList.map((photo, index) => (
                  <button
                    key={index}
                    className={`gallery-thumb-btn ${mainPhoto === photo ? 'gallery-thumb-btn--active' : ''}`}
                    onClick={() => setMainPhoto(photo)}
                    aria-label={`Afficher la photo ${index + 1}`}
                  >
                    <img src={photo} alt="Miniature" className="gallery-thumb-img" />
                  </button>
                ))}
              </div>
            </>
          )
        ) : (
          /* COMPARISONS SUB-TAB */
          <div className="comparisons-container">
            <div className="comparisons-header">
              <h3>Galerie de comparaisons Avant / Après</h3>
              <button
                className="btn-add-comparison"
                onClick={() => setIsUploadOpen(true)}
                type="button"
              >
                + Nouveau comparatif
              </button>
            </div>

            {localComparisons.length === 0 ? (
              <div
                className="tab-pane-empty"
                style={{
                  border: '1px dashed var(--color-border)',
                  borderRadius: 'var(--radius-lg)',
                }}
              >
                <span className="empty-pane-icon">🖼️</span>
                <h3>Aucun comparatif disponible</h3>
                <p>
                  Ajoutez des photos avant/après pour comparer l'état du bien avant et après les
                  travaux.
                </p>
                <button
                  className="empty-state-btn"
                  onClick={() => setIsUploadOpen(true)}
                  style={{ marginTop: 'var(--spacing-md)' }}
                  type="button"
                >
                  Ajouter le premier comparatif
                </button>
              </div>
            ) : (
              <div className="comparisons-grid">
                {localComparisons.map((comp) => (
                  <div key={comp.id} className="comparison-card">
                    <div className="comparison-card-images">
                      <div className="comparison-thumb-box">
                        <img src={comp.beforeUrl} alt="Avant" />
                        <span className="thumb-label">Avant</span>
                      </div>
                      <div className="comparison-thumb-box">
                        <img src={comp.afterUrl} alt="Après" />
                        <span className="thumb-label">Après</span>
                      </div>
                    </div>
                    <div className="comparison-card-body">
                      <span className="comparison-card-category">{comp.category}</span>
                      <h4 className="comparison-card-title">{comp.title}</h4>
                      <button
                        className="comparison-view-btn"
                        onClick={() => {
                          setSelectedComparison(comp);
                          setIsFullscreen(false);
                        }}
                        type="button"
                      >
                        Comparer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // 3. Documents tab component
  const renderDocsTab = () => {
    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(true);
    };

    const handleDragLeave = () => {
      setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFileUpload(e.dataTransfer.files);
      }
    };

    return (
      <div className="tab-pane-content pane-docs animate-fade-in-tab">
        {/* Drag & Drop Upload Zone */}
        <div
          className={`doc-upload-zone ${isDragOver ? 'doc-upload-zone--dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{ cursor: 'pointer' }}
        >
          <span className="upload-zone-icon" style={{ fontSize: '32px', marginBottom: '8px' }}>
            📤
          </span>
          <p
            className="upload-zone-text"
            style={{
              fontSize: '13px',
              margin: '0 0 4px 0',
              fontWeight: 'var(--font-weight-semibold)',
            }}
          >
            <strong>Glissez-déposez</strong> un document ici ou <strong>cliquez</strong> pour
            choisir
          </p>
          <span
            className="upload-zone-sub"
            style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}
          >
            Formats acceptés : PDF, PNG, JPG (Max 5 Mo)
          </span>
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
            style={{ display: 'none' }}
            accept=".pdf,image/png,image/jpeg,image/jpg"
            multiple
          />
        </div>

        {/* Uploading Files Progress Bars */}
        {uploadingFiles.length > 0 && (
          <div className="uploading-progress-list" style={{ marginTop: 'var(--spacing-md)' }}>
            {uploadingFiles.map((file) => (
              <div
                key={file.id}
                className="uploading-progress-item"
                style={{
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 14px',
                  backgroundColor: 'var(--color-bg-page)',
                  marginBottom: 'var(--spacing-sm)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '6px',
                    fontSize: '12px',
                  }}
                >
                  <span
                    style={{
                      fontWeight: 'var(--font-weight-semibold)',
                      color: 'var(--color-text-primary)',
                    }}
                  >
                    {file.name}
                  </span>
                  <span style={{ color: 'var(--color-text-muted)' }}>
                    {file.progress}% ({file.size})
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: '4px',
                    backgroundColor: 'var(--color-border)',
                    borderRadius: '2px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${file.progress}%`,
                      height: '100%',
                      backgroundColor: 'var(--color-brand)',
                      transition: 'width 0.15s ease-out',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Completed Documents List */}
        <div className="docs-list-wrapper" style={{ marginTop: 'var(--spacing-md)' }}>
          {localDocuments.length === 0 && uploadingFiles.length === 0 ? (
            <div
              className="tab-pane-empty"
              style={{
                border: '1px dashed var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '30px',
              }}
            >
              <span className="empty-pane-icon">📄</span>
              <h3>Aucun document dans le coffre</h3>
              <p>Déposez des contrats, diagnostics ou quittances de loyer pour ce bien.</p>
            </div>
          ) : (
            <ul className="docs-vault-list">
              {localDocuments.map((doc) => (
                <li key={doc.id} className="doc-vault-item">
                  <span className="doc-vault-icon" aria-hidden="true" style={{ fontSize: '24px' }}>
                    {doc.name.toLowerCase().endsWith('.pdf') ? '📕' : '🖼️'}
                  </span>
                  <div className="doc-vault-info">
                    <span className="doc-vault-name">{doc.name}</span>
                    <span className="doc-vault-meta">
                      Date d'ajout : {formatDate(doc.addedDate)} · Taille : {doc.size}
                    </span>
                  </div>
                  <div className="doc-vault-actions" style={{ display: 'flex', gap: '4px' }}>
                    <button
                      className="doc-vault-btn doc-vault-btn-preview"
                      onClick={() => handlePreviewDoc(doc)}
                      aria-label={`Prévisualiser le document ${doc.name}`}
                      title="Prévisualiser"
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '6px',
                        fontSize: '16px',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      👁️
                    </button>
                    <button
                      className="doc-vault-btn doc-vault-btn-download"
                      onClick={() => handleDownloadDoc(doc.name)}
                      aria-label={`Télécharger le document ${doc.name}`}
                      title="Télécharger"
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '6px',
                        fontSize: '16px',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      📥
                    </button>
                    <button
                      className="doc-vault-btn doc-vault-btn-delete"
                      onClick={() => handleDeleteDoc(doc.id)}
                      aria-label={`Supprimer le document ${doc.name}`}
                      title="Supprimer"
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '6px',
                        fontSize: '16px',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  };

  // 4. History timeline tab component
  const renderHistoryTab = () => {
    const historyList = property.history || [];
    if (historyList.length === 0) {
      return (
        <div className="tab-pane-content tab-pane-empty animate-fade-in-tab">
          <span className="empty-pane-icon">⏳</span>
          <h3>Aucun historique enregistré</h3>
          <p>
            Les événements futurs (baux, travaux, incidents résolus) s'afficheront ici
            chronologiquement.
          </p>
        </div>
      );
    }

    return (
      <div className="tab-pane-content pane-history animate-fade-in-tab">
        <div className="timeline-container">
          <div className="timeline-axis" aria-hidden="true" />
          <ul className="timeline-list">
            {historyList.map((event) => (
              <li key={event.id} className="timeline-item">
                <div className={`timeline-badge badge--${event.type}`} aria-hidden="true">
                  <span>{EVENT_ICON[event.type] || '📌'}</span>
                </div>
                <div className="timeline-panel">
                  <div className="timeline-header">
                    <h4 className="timeline-title">{event.title}</h4>
                    <span className="timeline-date">{formatDate(event.date)}</span>
                  </div>
                  <p className="timeline-body">{event.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  return (
    <div className="detail-content">
      {/* Header */}
      <div className="detail-header">
        <button className="detail-close-btn" onClick={onClose} aria-label="Fermer les détails">
          ✕
        </button>
        <span className={`property-badge ${getStatusBadgeClass(property.status)}`}>
          {getStatusLabel(property.status)}
        </span>
        <h2 className="detail-title">{property.name}</h2>
        <p className="detail-address">📍 {property.address}</p>
      </div>

      {/* Tabs Navigation Header */}
      <div className="detail-tabs-nav" role="tablist" aria-label="Sections du bien">
        {(['infos', 'photos', 'docs', 'history'] as TabType[]).map((tab) => (
          <button
            key={tab}
            className={`tab-nav-btn ${activeTab === tab ? 'tab-nav-btn--active' : ''}`}
            onClick={() => setActiveTab(tab)}
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls={`panel-${tab}`}
            id={`tab-${tab}`}
          >
            {tab === 'infos' && 'Infos'}
            {tab === 'photos' && 'Photos'}
            {tab === 'docs' && 'Coffre Fort'}
            {tab === 'history' && 'Historique'}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="detail-tab-body">
        <div
          role="tabpanel"
          id="panel-infos"
          aria-labelledby="tab-infos"
          hidden={activeTab !== 'infos'}
        >
          {activeTab === 'infos' && renderInfosTab()}
        </div>
        <div
          role="tabpanel"
          id="panel-photos"
          aria-labelledby="tab-photos"
          hidden={activeTab !== 'photos'}
        >
          {activeTab === 'photos' && renderPhotosTab()}
        </div>
        <div
          role="tabpanel"
          id="panel-docs"
          aria-labelledby="tab-docs"
          hidden={activeTab !== 'docs'}
        >
          {activeTab === 'docs' && renderDocsTab()}
        </div>
        <div
          role="tabpanel"
          id="panel-history"
          aria-labelledby="tab-history"
          hidden={activeTab !== 'history'}
        >
          {activeTab === 'history' && renderHistoryTab()}
        </div>
      </div>

      {/* Actions Footer */}
      <div className="detail-actions">
        <button className="detail-btn detail-btn--primary" onClick={onEdit}>
          Modifier la fiche
        </button>
        {property.status === 'occupé' && (
          <button className="detail-btn detail-btn--outline">Contacter le locataire</button>
        )}
        <button className="detail-btn detail-btn--danger" onClick={onDelete}>
          Supprimer le bien
        </button>
      </div>

      {/* ── Slide-over / Modal for Slider ──────────────────────── */}
      {selectedComparison && (
        <div
          className={`ba-slider-overlay ${isFullscreen ? 'ba-slider-overlay--fullscreen' : ''}`}
          role="dialog"
          aria-modal="true"
        >
          <div className="ba-slider-modal-container">
            <div className="ba-slider-modal-header">
              <h3>
                {selectedComparison.title} ({selectedComparison.category})
              </h3>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                <button
                  className="ba-toggle-fullscreen-btn"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  title={isFullscreen ? 'Réduire' : 'Plein écran'}
                  type="button"
                >
                  {isFullscreen ? '🗗 Réduire' : '⛶ Plein écran'}
                </button>
                <button
                  className="ba-modal-close-btn"
                  onClick={() => {
                    setSelectedComparison(null);
                    setIsFullscreen(false);
                  }}
                  aria-label="Fermer la visualisation"
                  type="button"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="ba-slider-modal-body">
              <BeforeAfterSlider comparison={selectedComparison} />
            </div>
          </div>
        </div>
      )}

      {/* ── Upload Form Modal ──────────────────────────────────── */}
      <ComparisonUploadForm
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSave={handleSaveComparison}
      />

      {/* ── Document Preview Modal ───────────────────────────────── */}
      {previewDoc && (
        <div
          className="doc-preview-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewDoc(null)}
        >
          <div className="doc-preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="doc-preview-header">
              <h3 className="doc-preview-title">{previewDoc.name}</h3>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="doc-preview-external-link"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    fontSize: '12px',
                    color: 'var(--color-brand)',
                    textDecoration: 'none',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '4px 10px',
                    backgroundColor: 'var(--color-bg-card)',
                  }}
                >
                  Ouvrir dans un nouvel onglet ↗
                </a>
                <button className="doc-preview-close-btn" onClick={() => setPreviewDoc(null)}>
                  ✕
                </button>
              </div>
            </div>

            <div className="doc-preview-body">
              {previewDoc.type === 'pdf' ? (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.name}
                  width="100%"
                  height="100%"
                  style={{ border: 'none', borderRadius: 'var(--radius-md)' }}
                />
              ) : (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    height: '100%',
                    width: '100%',
                    overflow: 'auto',
                  }}
                >
                  <img
                    src={previewDoc.url}
                    alt={previewDoc.name}
                    style={{
                      maxWidth: '100%',
                      maxHeight: '100%',
                      objectFit: 'contain',
                      borderRadius: 'var(--radius-md)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Before/After Comparison Slider Component ───────────────────────
function BeforeAfterSlider({ comparison }: { comparison: ComparisonPhoto }) {
  const [sliderVal, setSliderVal] = useState(50);

  return (
    <div className="ba-slider-widget">
      <div className="ba-slider-images-wrapper">
        {/* AFTER IMAGE (Background) */}
        <img src={comparison.afterUrl} alt="Après travaux" className="ba-img ba-img-after" />

        {/* BEFORE IMAGE (Clipped) */}
        <img
          src={comparison.beforeUrl}
          alt="Avant travaux"
          className="ba-img ba-img-before"
          style={{
            clipPath: `polygon(0 0, ${sliderVal}% 0, ${sliderVal}% 100%, 0 100%)`,
          }}
        />

        {/* Dynamic sliding bar and handle */}
        <div className="ba-slider-line" style={{ left: `${sliderVal}%` }}>
          <div className="ba-slider-handle">
            <span className="ba-slider-arrow">◀</span>
            <span className="ba-slider-arrow">▶</span>
          </div>
        </div>

        {/* Overlay Badges */}
        <span className="ba-badge ba-badge-before">AVANT</span>
        <span className="ba-badge ba-badge-after">APRÈS</span>

        {/* Range Input for dragging handler */}
        <input
          type="range"
          min="0"
          max="100"
          value={sliderVal}
          onChange={(e) => setSliderVal(Number(e.target.value))}
          className="ba-slider-range-input"
          aria-label="Ajuster le comparatif"
        />
      </div>
    </div>
  );
}
