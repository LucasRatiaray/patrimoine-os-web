import React, { useState, useEffect, useRef } from 'react';
import type {
  Property,
  PropertyFile,
  PropertyFileKind,
  PropertyStatus,
  ComparisonDraft,
  ComparisonPhoto,
} from '../../types/property';
import {
  ACCEPT_ATTRIBUTE,
  MAX_COMPARISONS_PER_PROPERTY,
  createComparison,
  deleteComparison,
  isApiFileUrl,
  deletePropertyFile,
  downloadFile,
  fetchProperty,
  formatFileSize,
  uploadPropertyFiles,
  validatePropertyFiles,
} from '../../services/propertyService';
import { getApiErrorMessage } from '../../services/apiError';
import { useApiFileUrl } from '../../hooks/useApiFileUrl';
import ComparisonUploadForm from './ComparisonUploadForm';
import './PropertyDetail.css';

interface PropertyDetailProps {
  property: Property;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRentOut?: () => void;
  /** Le bien a changé (fichiers ajoutés ou supprimés). */
  onPropertyChange?: (property: Property) => void;
}

type TabType = 'infos' | 'photos' | 'docs' | 'history';

const EVENT_ICON: Record<string, string> = {
  tenant: '👤',
  repair: '🛠️',
  incident: '🔧',
};

/** Photo de la galerie : déposée (servie par l'API) ou URL externe. */
interface GalleryItem {
  key: string;
  file?: PropertyFile;
  url?: string;
}

function GalleryImage({
  item,
  alt,
  className,
}: {
  item: GalleryItem;
  alt: string;
  className: string;
}) {
  const { url, failed } = useApiFileUrl(item.file?.url);
  const src = item.file ? url : item.url;
  if (!src) {
    return (
      <span className={`${className} gallery-img-placeholder`} role="img" aria-label={alt}>
        {failed ? 'Aperçu indisponible' : 'Chargement…'}
      </span>
    );
  }
  return <img src={src} alt={alt} className={className} />;
}

/** Image d'un comparatif : route de l'API (chargée avec le jeton) ou URL externe. */
function ComparisonImage({
  url,
  alt,
  className,
  style,
}: {
  url: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const apiUrl = isApiFileUrl(url) ? url : null;
  const { url: blobUrl, failed } = useApiFileUrl(apiUrl);
  const src = apiUrl ? blobUrl : url;
  if (!src) {
    return (
      <span
        className={`${className ?? ''} gallery-img-placeholder`}
        style={style}
        role="img"
        aria-label={alt}
      >
        {failed ? 'Aperçu indisponible' : 'Chargement…'}
      </span>
    );
  }
  return <img src={src} alt={alt} className={className} style={style} />;
}

function DocumentPreview({ file, onClose }: { file: PropertyFile; onClose: () => void }) {
  const { url, failed } = useApiFileUrl(file.url);
  const isPdf = file.mimeType === 'application/pdf';

  return (
    <div className="doc-preview-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="doc-preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="doc-preview-header">
          <h3 className="doc-preview-title">{file.name}</h3>
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="doc-preview-external-link"
              >
                Ouvrir dans un nouvel onglet ↗
              </a>
            )}
            <button
              className="doc-preview-close-btn"
              onClick={onClose}
              aria-label="Fermer l’aperçu"
              type="button"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="doc-preview-body">
          {!url ? (
            <p className="doc-preview-status" role="status">
              {failed ? 'Aperçu indisponible.' : 'Chargement du document…'}
            </p>
          ) : isPdf ? (
            <iframe
              src={url}
              title={file.name}
              width="100%"
              height="100%"
              style={{ border: 'none', borderRadius: 'var(--radius-md)' }}
            />
          ) : (
            <div className="doc-preview-image-wrapper">
              <img src={url} alt={file.name} className="doc-preview-image" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PropertyDetail({
  property,
  onClose,
  onEdit,
  onDelete,
  onRentOut,
  onPropertyChange,
}: PropertyDetailProps) {
  const [activeTab, setActiveTab] = useState<TabType>('infos');
  const [mainPhotoKey, setMainPhotoKey] = useState<string | null>(null);
  const [photoSubTab, setPhotoSubTab] = useState<'general' | 'comparisons'>('general');
  const [selectedComparison, setSelectedComparison] = useState<ComparisonPhoto | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  /** Envoi en cours : type de fichiers et avancement (0-100). */
  const [upload, setUpload] = useState<{ kind: PropertyFileKind; progress: number } | null>(null);
  const [fileError, setFileError] = useState<{ kind: PropertyFileKind; message: string } | null>(
    null,
  );
  const [isDragOver, setIsDragOver] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<PropertyFile | null>(null);
  const [comparisonError, setComparisonError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const uploadedPhotos = (property.files ?? []).filter((f) => f.kind === 'photo');
  const documents = (property.files ?? []).filter((f) => f.kind === 'document');
  const gallery: GalleryItem[] = [
    ...uploadedPhotos.map((file) => ({ key: file.id, file })),
    ...(property.photos ?? []).map((url, i) => ({ key: `url-${i}`, url })),
  ];
  const mainPhoto = gallery.find((item) => item.key === mainPhotoKey) ?? gallery[0];

  // Nouveau bien affiché : retour à l'onglet Infos, sans message d'un autre bien.
  useEffect(() => {
    setActiveTab('infos');
    setMainPhotoKey(null);
    setFileError(null);
    setPreviewDoc(null);
    setComparisonError('');
    setSelectedComparison(null);
  }, [property.id]);

  const comparisons = property.comparisons ?? [];

  /** L'erreur éventuelle remonte au formulaire, qui l'affiche. */
  const handleSaveComparison = async (draft: ComparisonDraft) => {
    const updated = await createComparison(property.id, draft);
    setIsUploadOpen(false);
    setComparisonError('');
    onPropertyChange?.(updated);
  };

  const handleDeleteComparison = async (comparison: ComparisonPhoto) => {
    if (!window.confirm(`Supprimer définitivement le comparatif « ${comparison.title} » ?`)) {
      return;
    }
    setComparisonError('');
    try {
      await deleteComparison(property.id, comparison.id);
      if (selectedComparison?.id === comparison.id) setSelectedComparison(null);
      onPropertyChange?.({
        ...property,
        comparisons: comparisons.filter((c) => c.id !== comparison.id),
      });
    } catch (err) {
      setComparisonError(getApiErrorMessage(err, 'La suppression a échoué.'));
    }
  };

  const canAddComparison = comparisons.length < MAX_COMPARISONS_PER_PROPERTY;

  const handleUpload = async (kind: PropertyFileKind, fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0 || upload) return;
    const existing = kind === 'photo' ? uploadedPhotos.length : documents.length;
    const problem = validatePropertyFiles(kind, files, existing);
    if (problem) {
      setFileError({ kind, message: problem });
      return;
    }

    setFileError(null);
    setUpload({ kind, progress: 0 });
    try {
      const updated = await uploadPropertyFiles(property.id, kind, files, (progress) =>
        setUpload({ kind, progress }),
      );
      onPropertyChange?.(updated);
    } catch (err) {
      setFileError({ kind, message: getApiErrorMessage(err, 'L’envoi a échoué.') });
      // Un lot a pu passer avant l'erreur : la fiche est relue.
      fetchProperty(property.id)
        .then((fresh) => onPropertyChange?.(fresh))
        .catch(() => undefined);
    } finally {
      setUpload(null);
    }
  };

  const handleDeleteFile = async (file: PropertyFile) => {
    const label = file.kind === 'photo' ? 'cette photo' : `le document « ${file.name} »`;
    if (!window.confirm(`Supprimer définitivement ${label} ?`)) return;

    setFileError(null);
    try {
      await deletePropertyFile(property.id, file.id);
      if (previewDoc?.id === file.id) setPreviewDoc(null);
      onPropertyChange?.({
        ...property,
        files: (property.files ?? []).filter((f) => f.id !== file.id),
      });
    } catch (err) {
      setFileError({
        kind: file.kind,
        message: getApiErrorMessage(err, 'La suppression a échoué.'),
      });
    }
  };

  const handleDownload = async (file: PropertyFile) => {
    setFileError(null);
    try {
      await downloadFile(file.url, file.name);
    } catch (err) {
      setFileError({
        kind: file.kind,
        message: getApiErrorMessage(err, 'Le téléchargement a échoué.'),
      });
    }
  };

  const renderUploadFeedback = (kind: PropertyFileKind) => (
    <>
      {upload?.kind === kind && (
        <div className="file-upload-progress">
          <div className="file-upload-progress-label">
            <span>Envoi en cours…</span>
            <span>{upload.progress}%</span>
          </div>
          <div
            className="file-upload-progress-track"
            role="progressbar"
            aria-label="Envoi des fichiers"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={upload.progress}
          >
            <div className="file-upload-progress-fill" style={{ width: `${upload.progress}%` }} />
          </div>
        </div>
      )}
      {fileError?.kind === kind && (
        <p className="file-upload-error" role="alert">
          ⚠️ {fileError.message}
        </p>
      )}
    </>
  );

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
              Ce bien immobilier est actuellement vacant. Vous pouvez enregistrer un nouveau contrat
              de bail pour y affecter un locataire.
            </p>
            <button type="button" className="btn-rent-out-property" onClick={onRentOut}>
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
            Comparatif Travaux ({comparisons.length})
          </button>
        </div>

        {photoSubTab === 'general' ? (
          <>
            <div className="gallery-toolbar">
              <span className="gallery-count">
                {uploadedPhotos.length} photo{uploadedPhotos.length > 1 ? 's' : ''} déposée
                {uploadedPhotos.length > 1 ? 's' : ''} (20 maximum)
              </span>
              <button
                type="button"
                className="btn-add-comparison"
                onClick={() => photoInputRef.current?.click()}
                disabled={upload !== null}
              >
                + Ajouter des photos
              </button>
              <input
                type="file"
                ref={photoInputRef}
                style={{ display: 'none' }}
                accept={ACCEPT_ATTRIBUTE.photo}
                multiple
                aria-label="Choisir des photos à ajouter"
                onChange={(e) => {
                  if (e.target.files) void handleUpload('photo', e.target.files);
                  e.target.value = '';
                }}
              />
            </div>
            {renderUploadFeedback('photo')}

            {gallery.length === 0 || !mainPhoto ? (
              <div className="tab-pane-empty">
                <span className="empty-pane-icon">🖼️</span>
                <h3>Aucune photo disponible</h3>
                <p>
                  Ajoutez des photos JPEG, PNG ou WebP (5 Mo maximum) : elles illustrent aussi
                  l’annonce quand le bien est publié.
                </p>
              </div>
            ) : (
              <>
                <div className="gallery-main-container">
                  <GalleryImage
                    item={mainPhoto}
                    alt={`${property.name} - Vue principale`}
                    className="gallery-main-img"
                  />
                  {mainPhoto.file && (
                    <button
                      type="button"
                      className="gallery-delete-btn"
                      onClick={() => mainPhoto.file && void handleDeleteFile(mainPhoto.file)}
                      aria-label={`Supprimer la photo ${mainPhoto.file.name}`}
                    >
                      🗑️ Supprimer
                    </button>
                  )}
                </div>
                <div className="gallery-thumbnails-grid">
                  {gallery.map((item, index) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`gallery-thumb-btn ${mainPhoto.key === item.key ? 'gallery-thumb-btn--active' : ''}`}
                      onClick={() => setMainPhotoKey(item.key)}
                      aria-label={`Afficher la photo ${index + 1}`}
                      aria-pressed={mainPhoto.key === item.key}
                    >
                      <GalleryImage item={item} alt="" className="gallery-thumb-img" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          /* COMPARISONS SUB-TAB */
          <div className="comparisons-container">
            <div className="comparisons-header">
              <h3>Galerie de comparaisons Avant / Après</h3>
              <button
                className="btn-add-comparison"
                onClick={() => setIsUploadOpen(true)}
                type="button"
                disabled={!canAddComparison}
                title={
                  canAddComparison
                    ? undefined
                    : `Limite de ${MAX_COMPARISONS_PER_PROPERTY} comparatifs atteinte`
                }
              >
                + Nouveau comparatif
              </button>
            </div>
            {comparisonError && (
              <p className="file-upload-error" role="alert">
                ⚠️ {comparisonError}
              </p>
            )}

            {comparisons.length === 0 ? (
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
                {comparisons.map((comp) => (
                  <div key={comp.id} className="comparison-card">
                    <div className="comparison-card-images">
                      <div className="comparison-thumb-box">
                        <ComparisonImage url={comp.beforeUrl} alt={`${comp.title} — avant`} />
                        <span className="thumb-label">Avant</span>
                      </div>
                      <div className="comparison-thumb-box">
                        <ComparisonImage url={comp.afterUrl} alt={`${comp.title} — après`} />
                        <span className="thumb-label">Après</span>
                      </div>
                    </div>
                    <div className="comparison-card-body">
                      <span className="comparison-card-category">{comp.category}</span>
                      <h4 className="comparison-card-title">{comp.title}</h4>
                      {comp.date && (
                        <span className="comparison-card-date">{formatDate(comp.date)}</span>
                      )}
                      <div className="comparison-card-actions">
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
                        <button
                          className="comparison-delete-btn"
                          onClick={() => void handleDeleteComparison(comp)}
                          type="button"
                          aria-label={`Supprimer le comparatif ${comp.title}`}
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </div>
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
        void handleUpload('document', e.dataTransfer.files);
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
          onClick={() => upload === null && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && upload === null) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Ajouter des documents au coffre-fort. Cliquez ou déposez des fichiers."
          aria-disabled={upload !== null}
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
            Formats acceptés : PDF, JPEG, PNG, WebP (5 Mo maximum, 30 documents par bien)
          </span>
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => {
              if (e.target.files) void handleUpload('document', e.target.files);
              e.target.value = '';
            }}
            style={{ display: 'none' }}
            accept={ACCEPT_ATTRIBUTE.document}
            multiple
          />
        </div>
        {renderUploadFeedback('document')}

        {/* Completed Documents List */}
        <div className="docs-list-wrapper" style={{ marginTop: 'var(--spacing-md)' }}>
          {documents.length === 0 ? (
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
              {documents.map((doc) => (
                <li key={doc.id} className="doc-vault-item">
                  <span className="doc-vault-icon" aria-hidden="true" style={{ fontSize: '24px' }}>
                    {doc.mimeType === 'application/pdf' ? '📕' : '🖼️'}
                  </span>
                  <div className="doc-vault-info">
                    <span className="doc-vault-name">{doc.name}</span>
                    <span className="doc-vault-meta">
                      Date d'ajout : {formatDate(doc.addedDate)} · Taille :{' '}
                      {formatFileSize(doc.size)}
                    </span>
                  </div>
                  <div className="doc-vault-actions">
                    <button
                      className="doc-vault-btn doc-vault-btn-preview"
                      onClick={() => setPreviewDoc(doc)}
                      aria-label={`Prévisualiser le document ${doc.name}`}
                      title="Prévisualiser"
                      type="button"
                    >
                      👁️
                    </button>
                    <button
                      className="doc-vault-btn doc-vault-btn-download"
                      onClick={() => void handleDownload(doc)}
                      aria-label={`Télécharger le document ${doc.name}`}
                      title="Télécharger"
                      type="button"
                    >
                      📥
                    </button>
                    <button
                      className="doc-vault-btn doc-vault-btn-delete"
                      onClick={() => void handleDeleteFile(doc)}
                      aria-label={`Supprimer le document ${doc.name}`}
                      title="Supprimer"
                      type="button"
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
      {previewDoc && <DocumentPreview file={previewDoc} onClose={() => setPreviewDoc(null)} />}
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
        <ComparisonImage
          url={comparison.afterUrl}
          alt="Après travaux"
          className="ba-img ba-img-after"
        />

        {/* BEFORE IMAGE (Clipped) */}
        <ComparisonImage
          url={comparison.beforeUrl}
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
