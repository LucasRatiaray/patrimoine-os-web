import React, { useCallback, useEffect, useState } from 'react';
import { Icon } from '../../ui/Icon';
import type { User } from '../../../types/api';
import type {
  CandidateApplication,
  CandidateDocument,
  CandidateDocumentCategory,
  CandidateStatus,
  Listing,
} from '../../../types/candidate';
import {
  REQUIRED_DOCUMENTS,
  downloadApplicationDocument,
  fetchApplications,
  fetchListings,
  submitApplication,
  updateApplicationStatus,
  validateDocument,
} from '../../../services/candidateService';
import { formatFileSize } from '../../../services/incidentService';
import { getApiErrorMessage } from '../../../services/apiError';
import { useApiFileUrl } from '../../../hooks/useApiFileUrl';
import type { PropertyFile } from '../../../types/property';
import './CandidatePortal.css';

interface CandidatePortalProps {
  user: User;
}

function ListingPhoto({ photo, alt }: { photo: PropertyFile; alt: string }) {
  const { url } = useApiFileUrl(photo.url);
  return url ? (
    <img src={url} alt={alt} className="listing-photo" />
  ) : (
    <span className="listing-photo listing-photo--loading" aria-hidden="true" />
  );
}

/** Aperçu de l'annonce choisie : photos du bailleur, loyer et description. */
function ListingPreview({ listing }: { listing: Listing }) {
  const photos = listing.uploadedPhotos ?? [];
  const externalPhotos = listing.photos ?? [];

  return (
    <section className="listing-preview" aria-label={`Annonce : ${listing.name}`}>
      {(photos.length > 0 || externalPhotos.length > 0) && (
        <div className="listing-photos">
          {photos.slice(0, 6).map((photo, i) => (
            <ListingPhoto key={photo.id} photo={photo} alt={`${listing.name} — photo ${i + 1}`} />
          ))}
          {photos.length === 0 &&
            externalPhotos
              .slice(0, 6)
              .map((url, i) => (
                <img
                  key={url}
                  src={url}
                  alt={`${listing.name} — photo ${i + 1}`}
                  className="listing-photo"
                />
              ))}
        </div>
      )}
      <p className="listing-meta">
        <Icon name="pin" size={16} /> {listing.address} · {formatEuros(listing.monthlyRent)} +{' '}
        {formatEuros(listing.charges)} de charges · DPE {listing.dpe} · Bailleur :{' '}
        {listing.ownerFirstName}
      </p>
      {listing.description && <p className="listing-description">{listing.description}</p>}
    </section>
  );
}

const STATUS_LABELS: Record<CandidateStatus, string> = {
  pending: 'En attente',
  accepted: 'Accepté',
  rejected: 'Refusé',
  withdrawn: 'Retiré',
};

const STATUS_CLASSES: Record<CandidateStatus, string> = {
  pending: 'cand-status--pending',
  accepted: 'cand-status--accepted',
  rejected: 'cand-status--rejected',
  withdrawn: 'cand-status--rejected',
};

const DOCUMENT_LABELS: Record<CandidateDocumentCategory, string> = {
  identity: "Pièce d'identité",
  residence: 'Justificatif de domicile',
  professional: 'Justificatif professionnel',
  tax: "Avis d'imposition",
};

const UPLOAD_SLOTS: { category: CandidateDocumentCategory; hint: string }[] = [
  { category: 'identity', hint: 'Charger pièce' },
  { category: 'residence', hint: 'Charger justificatif' },
  { category: 'professional', hint: 'Attestation / Contrat' },
  { category: 'tax', hint: "Avis d'imposition" },
];

const formatEuros = (amount: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);

/** Règle usuelle : des revenus d'au moins trois fois le loyer charges comprises. */
const isSolvent = (app: CandidateApplication) =>
  app.monthlyIncome >= (app.propertyRent + app.propertyCharges) * 3;

function DocumentDownloadButton({ document }: { document: CandidateDocument }) {
  const [error, setError] = useState('');

  return (
    <>
      <button
        type="button"
        className="doc-preview-download-btn"
        title="Télécharger la pièce"
        aria-label={`Télécharger ${document.name}`}
        onClick={() => {
          setError('');
          downloadApplicationDocument(document).catch((err) =>
            setError(getApiErrorMessage(err, 'Téléchargement impossible.')),
          );
        }}
      >
        <Icon name="download" size={22} />
      </button>
      {error && (
        <span className="doc-download-error" role="alert">
          {error}
        </span>
      )}
    </>
  );
}

export default function CandidatePortal({ user }: CandidatePortalProps) {
  const isOwner = user.role === 'OWNER' || user.role === 'ADMIN';

  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Formulaire candidat
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [occupation, setOccupation] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState<number | ''>('');
  const [comment, setComment] = useState('');
  const [documents, setDocuments] = useState<Partial<Record<CandidateDocumentCategory, File>>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Vue propriétaire
  const [ownerSearch, setOwnerSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CandidateStatus>('all');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [actionPending, setActionPending] = useState(false);

  const loadApplications = useCallback(async () => {
    try {
      setApplications(await fetchApplications());
      setLoadError('');
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Impossible de charger les candidatures.'));
    }
  }, []);

  useEffect(() => {
    const loads = [loadApplications()];
    if (!isOwner) {
      loads.push(
        fetchListings()
          .then(setListings)
          .catch((err) =>
            setLoadError(getApiErrorMessage(err, 'Impossible de charger les annonces.')),
          ),
      );
    }
    void Promise.all(loads).finally(() => setLoading(false));
  }, [isOwner, loadApplications]);

  const handleFileChange = (
    category: CandidateDocumentCategory,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const problem = validateDocument(file);
    setFormError(problem ?? '');
    if (!problem) setDocuments((prev) => ({ ...prev, [category]: file }));
  };

  const handleRemoveFile = (category: CandidateDocumentCategory) => {
    setDocuments((prev) => {
      const copy = { ...prev };
      delete copy[category];
      return copy;
    });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitSuccess(false);

    if (!selectedPropertyId) {
      setFormError('Veuillez sélectionner un bien immobilier.');
      return;
    }
    if (occupation.trim().length < 2) {
      setFormError('Veuillez renseigner votre profession.');
      return;
    }
    if (monthlyIncome === '' || monthlyIncome <= 0) {
      setFormError('Veuillez renseigner des revenus mensuels valides.');
      return;
    }
    const missing = REQUIRED_DOCUMENTS.find((category) => !documents[category]);
    if (missing) {
      setFormError(`${DOCUMENT_LABELS[missing]} : pièce obligatoire.`);
      return;
    }

    setSubmitting(true);
    try {
      await submitApplication(
        {
          propertyId: selectedPropertyId,
          occupation: occupation.trim(),
          monthlyIncome: Number(monthlyIncome),
          comment: comment.trim() || undefined,
        },
        documents,
      );
      setSubmitSuccess(true);
      setSelectedPropertyId('');
      setOccupation('');
      setMonthlyIncome('');
      setComment('');
      setDocuments({});
      await loadApplications();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Impossible d'envoyer votre dossier."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (
    appId: string,
    status: 'accepted' | 'rejected' | 'withdrawn',
  ) => {
    setActionError('');
    setActionPending(true);
    try {
      await updateApplicationStatus(appId, status);
      await loadApplications();
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Impossible de mettre à jour ce dossier.'));
    } finally {
      setActionPending(false);
    }
  };

  if (loading) {
    return <div className="candidate-portal-loading">Chargement du portail candidat...</div>;
  }

  // --- VUE PROPRIÉTAIRE ---
  if (isOwner) {
    const filteredApps = applications.filter((app) => {
      const search = ownerSearch.toLowerCase();
      const matchesSearch =
        app.applicantName.toLowerCase().includes(search) ||
        app.propertyName.toLowerCase().includes(search);
      const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
    const count = (status: CandidateStatus) =>
      applications.filter((a) => a.status === status).length;
    const selectedApp = applications.find((a) => a.id === selectedAppId);

    return (
      <div className="candidate-owner-container ui-page">
        <div className="candidate-owner-header ui-page-head">
          <div className="owner-header-title-block">
            <h2 className="sr-only">Gestion des candidatures</h2>
            <p className="owner-header-subtitle ui-page-intro">
              Consultez, analysez les justificatifs et validez les dossiers de location. Publiez une
              annonce depuis la fiche d&apos;un bien libre pour recevoir des candidatures.
            </p>
          </div>
          <div className="owner-stats-summary">
            <div className="owner-stat-card">
              <span className="owner-stat-val">{count('pending')}</span>
              <span className="owner-stat-lbl">En attente</span>
            </div>
            <div className="owner-stat-card">
              <span className="owner-stat-val">{count('accepted')}</span>
              <span className="owner-stat-lbl">Acceptés</span>
            </div>
          </div>
        </div>

        {loadError && (
          <div className="candidate-banner-error">
            <Icon name="alert" size={16} /> {loadError}
          </div>
        )}

        <div className="candidate-filters-bar">
          <div className="filter-search-wrapper">
            <span className="search-icon" aria-hidden="true">
              <Icon name="search" size={22} />
            </span>
            <input
              type="text"
              placeholder="Rechercher par candidat ou par bien..."
              aria-label="Rechercher par candidat ou par bien"
              className="owner-search-input"
              value={ownerSearch}
              onChange={(e) => setOwnerSearch(e.target.value)}
            />
          </div>
          <div className="filter-status-wrapper">
            {(['all', 'pending', 'accepted', 'rejected'] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={`status-filter-btn ${statusFilter === status ? 'active' : ''}`}
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'all'
                  ? `Tous (${applications.length})`
                  : `${status === 'pending' ? 'En attente' : status === 'accepted' ? 'Acceptés' : 'Refusés'} (${count(status)})`}
              </button>
            ))}
          </div>
        </div>

        <div className="owner-portal-grid">
          <div className="applications-list-pane">
            {filteredApps.length === 0 ? (
              <div className="empty-applications-box">
                <span className="empty-icon">
                  <Icon name="folder" size={16} />
                </span>
                <p>Aucun dossier de candidature ne correspond à vos critères.</p>
              </div>
            ) : (
              filteredApps.map((app) => {
                const solvent = isSolvent(app);
                return (
                  <button
                    type="button"
                    key={app.id}
                    className={`candidate-app-card ${selectedAppId === app.id ? 'selected' : ''}`}
                    aria-pressed={selectedAppId === app.id}
                    onClick={() => {
                      setSelectedAppId(app.id);
                      setActionError('');
                    }}
                  >
                    <div className="app-card-header">
                      <div>
                        <h3 className="candidate-name">{app.applicantName}</h3>
                        <span className="candidate-job">{app.occupation}</span>
                      </div>
                      <span className={`cand-badge ${STATUS_CLASSES[app.status]}`}>
                        {STATUS_LABELS[app.status]}
                      </span>
                    </div>

                    <div className="app-card-property-info">
                      <span className="property-tag">
                        <Icon name="pin" size={16} /> {app.propertyName}
                      </span>
                    </div>

                    <div className="app-card-metrics">
                      <div className="metric-item">
                        <span className="metric-val">{formatEuros(app.monthlyIncome)}/mois</span>
                        <span className="metric-lbl">Revenus</span>
                      </div>
                      <div className="metric-item">
                        <span className={`solvability-indicator ${solvent ? 'good' : 'warning'}`}>
                          {solvent ? '>= 3x Loyer' : '< 3x Loyer'}
                        </span>
                        <span className="metric-lbl">Solvabilité</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="application-details-pane">
            {selectedApp ? (
              <div className="details-card">
                <div className="details-header">
                  <h3>Détails de la candidature</h3>
                  <button
                    type="button"
                    className="close-details-btn"
                    aria-label="Fermer le détail"
                    onClick={() => setSelectedAppId(null)}
                  >
                    ×
                  </button>
                </div>

                <div className="details-section user-identity">
                  <div className="details-avatar" aria-hidden="true">
                    {selectedApp.applicantName[0]}
                  </div>
                  <div>
                    <h4>{selectedApp.applicantName}</h4>
                    <p className="details-email">
                      <Icon name="mail" size={16} /> {selectedApp.applicantEmail}
                    </p>
                    <p className="details-date">
                      Déposé le : {new Date(selectedApp.submittedAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>

                <div className="details-section property-details-row">
                  <h5>Bien recherché</h5>
                  <p className="propertyName-highlight">
                    <Icon name="home" size={16} /> {selectedApp.propertyName}
                  </p>
                  <p className="details-date">
                    Loyer : {formatEuros(selectedApp.propertyRent + selectedApp.propertyCharges)}{' '}
                    charges comprises
                  </p>
                </div>

                <div className="details-section financial-details">
                  <h5>Situation & Solvabilité</h5>
                  <div className="financial-grid">
                    <div className="financial-item">
                      <span className="financial-label">Situation professionnelle</span>
                      <span className="financial-value">{selectedApp.occupation}</span>
                    </div>
                    <div className="financial-item">
                      <span className="financial-label">Revenus nets</span>
                      <span className="financial-value">
                        {formatEuros(selectedApp.monthlyIncome)} / mois
                      </span>
                    </div>
                  </div>
                </div>

                {selectedApp.comment && (
                  <div className="details-section candidate-message">
                    <h5>Message du candidat</h5>
                    <p className="message-bubble-style">« {selectedApp.comment} »</p>
                  </div>
                )}

                <div className="details-section candidate-documents-list">
                  <h5>Pièces justificatives ({selectedApp.documents.length})</h5>
                  {selectedApp.documentsPurged ? (
                    <p className="details-date">
                      Justificatifs supprimés : le dossier n&apos;a pas été retenu.
                    </p>
                  ) : (
                    <div className="docs-download-grid">
                      {selectedApp.documents.map((doc) => (
                        <div key={doc.id} className="doc-download-item">
                          <div className="doc-item-info">
                            <span className="doc-icon-style" aria-hidden="true">
                              <Icon name="doc" size={22} />
                            </span>
                            <div className="doc-item-texts">
                              <span className="doc-title-style" title={doc.name}>
                                {doc.name}
                              </span>
                              <span className="doc-meta-style">
                                {DOCUMENT_LABELS[doc.category]} • {formatFileSize(doc.size)}
                              </span>
                            </div>
                          </div>
                          <DocumentDownloadButton document={doc} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {actionError && (
                  <div className="candidate-banner-error">
                    <Icon name="alert" size={16} /> {actionError}
                  </div>
                )}

                {selectedApp.status === 'pending' ? (
                  <div className="details-action-buttons">
                    <button
                      type="button"
                      className="btn-action-accept"
                      disabled={actionPending}
                      onClick={() => void handleUpdateStatus(selectedApp.id, 'accepted')}
                    >
                      <Icon name="check" size={16} /> Accepter le dossier
                    </button>
                    <button
                      type="button"
                      className="btn-action-reject"
                      disabled={actionPending}
                      onClick={() => void handleUpdateStatus(selectedApp.id, 'rejected')}
                    >
                      <Icon name="close" size={16} /> Refuser le dossier
                    </button>
                  </div>
                ) : (
                  <div className="details-action-completed">
                    <span className={`status-summary-text ${STATUS_CLASSES[selectedApp.status]}`}>
                      {selectedApp.status === 'accepted'
                        ? 'Dossier traité : candidature acceptée. La fiche locataire a été créée et l’annonce retirée : créez le bail depuis la page Locataires.'
                        : selectedApp.status === 'withdrawn'
                          ? 'Le candidat a retiré son dossier.'
                          : 'Dossier traité : candidature refusée.'}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="details-empty-box">
                <span className="empty-icon-details">
                  <Icon name="folder" size={16} />
                </span>
                <p>
                  Sélectionnez un dossier dans la liste de gauche pour en visualiser les détails,
                  vérifier la solvabilité et télécharger les pièces justificatives.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- VUE CANDIDAT ---
  return (
    <div className="candidate-portal-container-style">
      <div className="candidate-portal-grid-layout">
        <div className="candidate-form-card">
          <h2 className="portal-section-title">Soumettre un dossier de location</h2>
          <p className="portal-section-desc">
            Constituez votre dossier de location en renseignant vos revenus et en chargeant les
            justificatifs exigés. Seuls les justificatifs autorisés par la réglementation vous sont
            demandés ; ils sont supprimés si votre dossier n&apos;est pas retenu.
          </p>

          {submitSuccess && (
            <div className="candidate-banner-success" role="status">
              <Icon name="check" size={16} /> Votre dossier a été transmis au propriétaire, qui a
              été prévenu par e-mail. Vous recevrez sa réponse par e-mail.
            </div>
          )}

          {(formError || loadError) && (
            <div className="candidate-banner-error" role="alert">
              <Icon name="alert" size={16} /> {formError || loadError}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="portal-candidate-form" noValidate>
            <div className="form-group-item">
              <label htmlFor="property-select">Bien immobilier convoité *</label>
              <select
                id="property-select"
                className="form-input-element"
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
              >
                <option value="">
                  {listings.length === 0
                    ? '-- Aucune annonce publiée pour le moment --'
                    : '-- Sélectionnez une annonce --'}
                </option>
                {listings.map((listing) => (
                  <option key={listing.id} value={listing.id}>
                    {listing.name} — {formatEuros(listing.monthlyRent + listing.charges)} cc (
                    {listing.address})
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const selected = listings.find((l) => l.id === selectedPropertyId);
              return selected ? <ListingPreview listing={selected} /> : null;
            })()}

            <div className="form-row-two-columns">
              <div className="form-group-item">
                <label htmlFor="input-occupation">Profession / Situation *</label>
                <input
                  id="input-occupation"
                  type="text"
                  placeholder="Ex: CDI Ingénieur, Étudiant..."
                  className="form-input-element"
                  maxLength={100}
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                />
              </div>

              <div className="form-group-item">
                <label htmlFor="input-income">Revenus nets mensuels (€) *</label>
                <input
                  id="input-income"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Ex: 2500"
                  className="form-input-element"
                  value={monthlyIncome}
                  onChange={(e) =>
                    setMonthlyIncome(e.target.value === '' ? '' : Number(e.target.value))
                  }
                />
              </div>
            </div>

            <div className="form-group-item">
              <label htmlFor="textarea-comment">Message ou commentaire complémentaire</label>
              <textarea
                id="textarea-comment"
                placeholder="Ex: Garant physique disponible, informations complémentaires..."
                className="form-textarea-element"
                rows={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

            <div className="form-attachments-section">
              <h3 className="attachments-title">
                Pièces justificatives (PDF, JPG, PNG ou WebP, 5 Mo maximum)
              </h3>

              <div className="attachments-upload-grid">
                {UPLOAD_SLOTS.map(({ category, hint }) => {
                  const file = documents[category];
                  const required = REQUIRED_DOCUMENTS.includes(category);
                  return (
                    <div key={category} className="upload-box-wrapper">
                      <span className="upload-box-label">
                        {DOCUMENT_LABELS[category]}
                        {required ? ' *' : ''}
                      </span>
                      {file ? (
                        <div className="uploaded-file-row">
                          <span className="file-name-span" title={file.name}>
                            {file.name}
                          </span>
                          <button
                            type="button"
                            className="btn-remove-attachment"
                            aria-label={`Retirer ${file.name}`}
                            onClick={() => handleRemoveFile(category)}
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <label className="upload-box-dropzone">
                          <span className="dropzone-plus" aria-hidden="true">
                            +
                          </span>
                          <span className="dropzone-text">{hint}</span>
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp"
                            className="file-hidden-input"
                            aria-label={DOCUMENT_LABELS[category]}
                            onChange={(e) => handleFileChange(category, e)}
                          />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="btn-submit-candidate-form" disabled={submitting}>
              {submitting ? 'Envoi en cours...' : 'Envoyer ma candidature'}
            </button>
          </form>
        </div>

        <div className="candidate-tracking-pane">
          <h2 className="portal-section-title">Suivi de mes candidatures</h2>
          <p className="portal-section-desc">
            Retrouvez ci-dessous le statut de vos dossiers déposés auprès des bailleurs.
          </p>

          {actionError && (
            <div className="candidate-banner-error">
              <Icon name="alert" size={16} /> {actionError}
            </div>
          )}

          {applications.length === 0 ? (
            <div className="empty-tracking-box">
              <span className="empty-icon-tracking">
                <Icon name="mail" size={16} />
              </span>
              <p>Vous n&apos;avez soumis aucun dossier de location pour le moment.</p>
            </div>
          ) : (
            <div className="tracking-cards-stack">
              {applications.map((app) => (
                <div key={app.id} className="tracking-status-card">
                  <div className="tracking-card-header">
                    <h3>{app.propertyName}</h3>
                    <span className={`cand-badge ${STATUS_CLASSES[app.status]}`}>
                      {STATUS_LABELS[app.status]}
                    </span>
                  </div>

                  <div className="tracking-card-details-grid">
                    <div className="grid-cell">
                      <span className="cell-lbl">Profession déclarée</span>
                      <span className="cell-val">{app.occupation}</span>
                    </div>
                    <div className="grid-cell">
                      <span className="cell-lbl">Revenus déclarés</span>
                      <span className="cell-val">{formatEuros(app.monthlyIncome)}/mois</span>
                    </div>
                    <div className="grid-cell">
                      <span className="cell-lbl">Date de soumission</span>
                      <span className="cell-val">
                        {new Date(app.submittedAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </div>

                  <div className="tracking-card-docs">
                    <span className="docs-section-title">Pièces soumises :</span>
                    {app.documentsPurged ? (
                      <span className="cell-lbl">supprimées (dossier clos)</span>
                    ) : (
                      <div className="docs-badge-row">
                        {app.documents.map((doc) => (
                          <span key={doc.id} className="doc-mini-badge" title={doc.name}>
                            <Icon name="doc" size={16} /> {DOCUMENT_LABELS[doc.category]}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {app.status === 'accepted' && (
                    <p className="tracking-card-note">
                      Dossier retenu : votre bailleur vous contactera pour signer le bail. Il
                      apparaîtra ensuite dans votre espace locataire.
                    </p>
                  )}

                  {app.status === 'pending' && (
                    <button
                      type="button"
                      className="btn-withdraw-application"
                      disabled={actionPending}
                      onClick={() => {
                        if (
                          window.confirm('Retirer ce dossier ? Vos justificatifs seront supprimés.')
                        ) {
                          void handleUpdateStatus(app.id, 'withdrawn');
                        }
                      }}
                    >
                      Retirer mon dossier
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
