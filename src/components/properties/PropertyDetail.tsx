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
import { PropertyCover } from './PropertyCover';
import { Icon, type IconName } from '../ui/Icon';
import './PropertyDetail.css';

interface PropertyDetailProps {
  property: Property;
  /** Conservé pour compatibilité : le retour à la liste est géré par la page parente. */
  onClose?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRentOut?: () => void;
  /** Le bien a changé (fichiers ajoutés ou supprimés). */
  onPropertyChange?: (property: Property) => void;
}

type TabType = 'infos' | 'photos' | 'docs' | 'history';

const EVENT_ICON: Record<string, IconName> = {
  tenant: 'users',
  repair: 'wrench',
  incident: 'alert',
};

const TABS: { id: TabType; label: string }[] = [
  { id: 'infos', label: 'Infos' },
  { id: 'photos', label: 'Photos' },
  { id: 'docs', label: 'Coffre-fort' },
  { id: 'history', label: 'Historique' },
];

const STATUS_BADGE: Record<PropertyStatus, string> = {
  libre: 'ui-badge-ok',
  occupé: 'ui-badge-brand',
  travaux: 'ui-badge-warn',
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
              <Icon name="close" size={18} />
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
          <Icon name="alert" size={16} />
          {fileError.message}
        </p>
      )}
    </>
  );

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
          <span className="spec-label">Loyer mensuel</span>
          <span className="spec-value">{formatCurrency(property.monthlyRent)}</span>
        </div>
        <div className="spec-item">
          <span className="spec-label">Charges</span>
          <span className="spec-value">{formatCurrency(property.charges)} / mois</span>
        </div>
        <div className="spec-item">
          <span className="spec-label">Dépôt de garantie</span>
          <span className="spec-value">{formatCurrency(property.deposit)}</span>
        </div>
        <div className="spec-item">
          <span className="spec-label">Diagnostic (DPE)</span>
          <span className="spec-value spec-value--dpe">{property.dpe}</span>
        </div>
      </div>

      {/* Description */}
      <div className="detail-section">
        <h3 className="detail-section-title">Description</h3>
        <p className="detail-description">{property.description}</p>
      </div>

      {/* Tenant Contract Info */}
      {property.status === 'occupé' && (
        <div className="detail-section detail-section--contract">
          <h3 className="detail-section-title">Bail en cours</h3>
          <div className="tenant-info-card">
            <div className="tenant-info-row">
              <span className="info-label">Locataire principal</span>
              <span className="info-value">{property.tenantName}</span>
            </div>
            <div className="tenant-info-row">
              <span className="info-label">Début du bail</span>
              <span className="info-value">
                {property.leaseStart ? formatDate(property.leaseStart) : 'Non renseigné'}
              </span>
            </div>
            <div className="tenant-info-row">
              <span className="info-label">Durée du bail</span>
              <span className="info-value">{property.leaseDuration}</span>
            </div>
          </div>
        </div>
      )}

      {/* Lease Creation Section */}
      {property.status === 'libre' && onRentOut && (
        <div className="detail-section detail-section--contract">
          <h3 className="detail-section-title">Mettre en location</h3>
          <div className="rent-out-prompt-card">
            <p className="rent-out-prompt-text">
              Ce bien immobilier est actuellement vacant. Vous pouvez enregistrer un nouveau contrat
              de bail pour y affecter un locataire.
            </p>
            <button type="button" className="btn-rent-out-property" onClick={onRentOut}>
              <Icon name="key" size={18} />
              Mettre en location (créer un bail)
            </button>
          </div>
        </div>
      )}

      {/* Revenus : chiffres calculés à partir du bien, sans estimation. */}
      <div className="detail-section">
        <h3 className="detail-section-title">Revenus locatifs</h3>
        <dl className="detail-income">
          <div>
            <dt>Loyer charges comprises</dt>
            <dd className="num">
              {formatCurrency(property.monthlyRent + property.charges)} / mois
            </dd>
          </div>
          <div>
            <dt>Loyer annuel hors charges</dt>
            <dd className="num">{formatCurrency(property.monthlyRent * 12)}</dd>
          </div>
        </dl>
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
                <span className="ui-empty-icon">
                  <Icon name="image" size={24} />
                </span>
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
                      <Icon name="trash" size={16} />
                      Supprimer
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
                <Icon name="alert" size={16} />
                {comparisonError}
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
                <span className="ui-empty-icon">
                  <Icon name="image" size={24} />
                </span>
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
                          <Icon name="trash" size={18} />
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
            <Icon name="upload" size={28} />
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
              <span className="ui-empty-icon">
                <Icon name="doc" size={24} />
              </span>
              <h3>Aucun document dans le coffre</h3>
              <p>Déposez des contrats, diagnostics ou quittances de loyer pour ce bien.</p>
            </div>
          ) : (
            <ul className="docs-vault-list">
              {documents.map((doc) => (
                <li key={doc.id} className="doc-vault-item">
                  <span className="doc-vault-icon" aria-hidden="true" style={{ fontSize: '24px' }}>
                    <Icon name={doc.mimeType === 'application/pdf' ? 'doc' : 'image'} size={22} />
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
                      <Icon name="eye" size={18} />
                    </button>
                    <button
                      className="doc-vault-btn doc-vault-btn-download"
                      onClick={() => void handleDownload(doc)}
                      aria-label={`Télécharger le document ${doc.name}`}
                      title="Télécharger"
                      type="button"
                    >
                      <Icon name="download" size={18} />
                    </button>
                    <button
                      className="doc-vault-btn doc-vault-btn-delete"
                      onClick={() => void handleDeleteFile(doc)}
                      aria-label={`Supprimer le document ${doc.name}`}
                      title="Supprimer"
                      type="button"
                    >
                      <Icon name="trash" size={18} />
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
                  <Icon name={EVENT_ICON[event.type] ?? 'pin'} size={16} />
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
      {/* Bannière seulement s'il y a une photo : une illustration vide n'apporte rien. */}
      {(uploadedPhotos.length > 0 || (property.photos?.length ?? 0) > 0 || property.imageUrl) && (
        <PropertyCover property={property} className="detail-cover" />
      )}

      <div className="detail-header">
        <div className="detail-heading">
          <div className="detail-badges">
            <span className={`ui-badge ${STATUS_BADGE[property.status]}`}>
              {getStatusLabel(property.status)}
            </span>
            {property.listed && property.status === 'libre' && (
              <span className="ui-badge ui-badge-info">Annonce publiée</span>
            )}
          </div>
          <h2 className="detail-title">{property.name}</h2>
          <p className="detail-address">
            <Icon name="pin" size={16} />
            {property.address}
          </p>
        </div>
        <div className="detail-header-actions">
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onEdit}>
            <Icon name="pencil" size={16} />
            Modifier
          </button>
          <button type="button" className="ui-btn ui-btn-danger-ghost" onClick={onDelete}>
            <Icon name="trash" size={16} />
            Supprimer
          </button>
        </div>
      </div>

      <div className="detail-tabs-nav" role="tablist" aria-label="Sections du bien">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-nav-btn ${activeTab === tab.id ? 'tab-nav-btn--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => {
              const next =
                e.key === 'ArrowRight'
                  ? (index + 1) % TABS.length
                  : e.key === 'ArrowLeft'
                    ? (index - 1 + TABS.length) % TABS.length
                    : e.key === 'Home'
                      ? 0
                      : e.key === 'End'
                        ? TABS.length - 1
                        : null;
              if (next === null) return;
              e.preventDefault();
              setActiveTab(TABS[next].id);
              document.getElementById(`tab-${TABS[next].id}`)?.focus();
            }}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
          >
            {tab.label}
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
                  {isFullscreen ? 'Réduire' : 'Plein écran'}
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
                  <Icon name="close" size={18} />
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
