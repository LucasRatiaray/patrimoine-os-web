import React, { useState, useEffect } from 'react';
import type { User } from '../../../types/api';
import type {
  CandidateApplication,
  CandidateDocument,
  CandidateStatus,
} from '../../../types/candidate';
import {
  fetchApplications,
  submitApplication,
  updateApplicationStatus,
} from '../../../services/candidateService';
import { MOCK_PROPERTIES } from '../../../mocks/tenantPortalDemoData';
import './CandidatePortal.css';

interface CandidatePortalProps {
  user: User;
}

export default function CandidatePortal({ user }: CandidatePortalProps) {
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [loading, setLoading] = useState(true);

  // Candidate form states
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [occupation, setOccupation] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState<number | ''>('');
  const [comment, setComment] = useState('');

  // File upload simulation states
  const [uploadedFiles, setUploadedFiles] = useState<
    Record<string, { name: string; size: string }>
  >({});
  const [formError, setFormError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Owner view filter states
  const [ownerSearch, setOwnerSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CandidateStatus>('all');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  useEffect(() => {
    loadApplications();
  }, [user]);

  const loadApplications = async () => {
    setLoading(true);
    const data = await fetchApplications();
    setApplications(data);
    setLoading(false);
  };

  // Filter properties with status "libre" for the candidate dropdown
  const availableProperties = MOCK_PROPERTIES.filter((p) => p.status === 'libre');

  // Handle mock file selection
  const handleFileChange = (category: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Format file size nicely
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      const sizeKB = (file.size / 1024).toFixed(0);
      const displaySize = parseFloat(sizeMB) > 0.1 ? `${sizeMB} MB` : `${sizeKB} KB`;

      setUploadedFiles((prev) => ({
        ...prev,
        [category]: {
          name: file.name,
          size: displaySize,
        },
      }));
    }
  };

  // Remove uploaded file
  const handleRemoveFile = (category: string) => {
    setUploadedFiles((prev) => {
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
    if (!occupation.trim()) {
      setFormError('Veuillez renseigner votre profession.');
      return;
    }
    if (monthlyIncome === '' || monthlyIncome <= 0) {
      setFormError('Veuillez renseigner des revenus mensuels valides.');
      return;
    }
    if (!uploadedFiles['identity']) {
      setFormError("La pièce d'identité est obligatoire.");
      return;
    }
    if (!uploadedFiles['residence']) {
      setFormError('Le justificatif de domicile est obligatoire.');
      return;
    }

    const selectedProp = MOCK_PROPERTIES.find((p) => p.id === selectedPropertyId);
    if (!selectedProp) return;

    // Build documents array
    const docs: CandidateDocument[] = Object.entries(uploadedFiles).map(
      ([cat, fileInfo], index) => ({
        id: `doc-cand-new-${index}-${Date.now()}`,
        category: cat as 'identity' | 'residence' | 'professional' | 'tax',
        name: fileInfo.name,
        size: fileInfo.size,
        uploadedAt: new Date().toISOString(),
      }),
    );

    const appData = {
      tenantId: user.id,
      tenantName: `${user.firstName} ${user.lastName}`,
      tenantEmail: user.email,
      propertyId: selectedPropertyId,
      propertyName: selectedProp.name,
      monthlyIncome: Number(monthlyIncome),
      occupation,
      comment: comment.trim() || undefined,
      documents: docs,
    };

    await submitApplication(appData);
    setSubmitSuccess(true);

    // Reset form fields
    setSelectedPropertyId('');
    setOccupation('');
    setMonthlyIncome('');
    setComment('');
    setUploadedFiles({});

    // Refresh application list
    await loadConversationsAndApplications();
  };

  const loadConversationsAndApplications = async () => {
    await loadApplications();
  };

  // Handle owner actions
  const handleUpdateStatus = async (appId: string, status: CandidateStatus) => {
    const updated = await updateApplicationStatus(appId, status);
    if (updated) {
      // If approved, virtually set the property status to busy/occupé
      if (status === 'accepted') {
        const prop = MOCK_PROPERTIES.find((p) => p.id === updated.propertyId);
        if (prop) {
          prop.status = 'occupé';
        }
      }
      loadApplications();
    }
  };

  const getStatusLabel = (status: CandidateStatus) => {
    switch (status) {
      case 'pending':
        return 'En attente';
      case 'accepted':
        return 'Accepté';
      case 'rejected':
        return 'Refusé';
    }
  };

  const getStatusClass = (status: CandidateStatus) => {
    switch (status) {
      case 'pending':
        return 'cand-status--pending';
      case 'accepted':
        return 'cand-status--accepted';
      case 'rejected':
        return 'cand-status--rejected';
    }
  };

  const getDocCategoryLabel = (category: string) => {
    switch (category) {
      case 'identity':
        return "Pièce d'identité";
      case 'residence':
        return 'Justificatif de domicile';
      case 'professional':
        return 'Contrat de travail';
      case 'tax':
        return "Avis d'imposition";
      default:
        return category;
    }
  };

  if (loading) {
    return <div className="candidate-portal-loading">Chargement du portail candidat...</div>;
  }

  // --- RENDER OWNER VIEW ---
  if (user.role === 'OWNER' || user.role === 'ADMIN') {
    const filteredApps = applications.filter((app) => {
      const matchesSearch =
        app.tenantName.toLowerCase().includes(ownerSearch.toLowerCase()) ||
        app.propertyName.toLowerCase().includes(ownerSearch.toLowerCase());

      const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    const selectedApp = applications.find((a) => a.id === selectedAppId);

    return (
      <div className="candidate-owner-container">
        <div className="candidate-owner-header">
          <div className="owner-header-title-block">
            <h2>Gestion des candidatures</h2>
            <p className="owner-header-subtitle">
              Consultez, analysez les justificatifs et validez les dossiers de location.
            </p>
          </div>
          <div className="owner-stats-summary">
            <div className="owner-stat-card">
              <span className="owner-stat-val">
                {applications.filter((a) => a.status === 'pending').length}
              </span>
              <span className="owner-stat-lbl">En attente</span>
            </div>
            <div className="owner-stat-card">
              <span className="owner-stat-val">
                {applications.filter((a) => a.status === 'accepted').length}
              </span>
              <span className="owner-stat-lbl">Acceptés</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="candidate-filters-bar">
          <div className="filter-search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Rechercher par candidat ou par bien..."
              className="owner-search-input"
              value={ownerSearch}
              onChange={(e) => setOwnerSearch(e.target.value)}
            />
          </div>
          <div className="filter-status-wrapper">
            <button
              className={`status-filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Tous ({applications.length})
            </button>
            <button
              className={`status-filter-btn ${statusFilter === 'pending' ? 'active' : ''}`}
              onClick={() => setStatusFilter('pending')}
            >
              En attente ({applications.filter((a) => a.status === 'pending').length})
            </button>
            <button
              className={`status-filter-btn ${statusFilter === 'accepted' ? 'active' : ''}`}
              onClick={() => setStatusFilter('accepted')}
            >
              Acceptés ({applications.filter((a) => a.status === 'accepted').length})
            </button>
            <button
              className={`status-filter-btn ${statusFilter === 'rejected' ? 'active' : ''}`}
              onClick={() => setStatusFilter('rejected')}
            >
              Refusés ({applications.filter((a) => a.status === 'rejected').length})
            </button>
          </div>
        </div>

        {/* Main layout with list and details drawer */}
        <div className="owner-portal-grid">
          <div className="applications-list-pane">
            {filteredApps.length === 0 ? (
              <div className="empty-applications-box">
                <span className="empty-icon">📁</span>
                <p>Aucun dossier de candidature ne correspond à vos critères.</p>
              </div>
            ) : (
              filteredApps.map((app) => {
                // Find property rent for calculation
                const prop = MOCK_PROPERTIES.find((p) => p.id === app.propertyId);
                const rentTotal = prop ? prop.monthlyRent + prop.charges : 0;
                const isSolvable = app.monthlyIncome >= rentTotal * 3;

                return (
                  <div
                    key={app.id}
                    className={`candidate-app-card ${selectedAppId === app.id ? 'selected' : ''}`}
                    onClick={() => setSelectedAppId(app.id)}
                  >
                    <div className="app-card-header">
                      <div>
                        <h4 className="candidate-name">{app.tenantName}</h4>
                        <span className="candidate-job">{app.occupation}</span>
                      </div>
                      <span className={`cand-badge ${getStatusClass(app.status)}`}>
                        {getStatusLabel(app.status)}
                      </span>
                    </div>

                    <div className="app-card-property-info">
                      <span className="property-tag">📍 {app.propertyName}</span>
                    </div>

                    <div className="app-card-metrics">
                      <div className="metric-item">
                        <span className="metric-val">{app.monthlyIncome} €/mois</span>
                        <span className="metric-lbl">Revenus</span>
                      </div>
                      <div className="metric-item">
                        <span
                          className={`solvability-indicator ${isSolvable ? 'good' : 'warning'}`}
                        >
                          {isSolvable ? '>= 3x Loyer' : '< 3x Loyer'}
                        </span>
                        <span className="metric-lbl">Solvabilité</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="application-details-pane">
            {selectedApp ? (
              <div className="details-card">
                <div className="details-header">
                  <h3>Détails de la candidature</h3>
                  <button className="close-details-btn" onClick={() => setSelectedAppId(null)}>
                    ×
                  </button>
                </div>

                <div className="details-section user-identity">
                  <div className="details-avatar">{selectedApp.tenantName[0]}</div>
                  <div>
                    <h4>{selectedApp.tenantName}</h4>
                    <p className="details-email">✉️ {selectedApp.tenantEmail}</p>
                    <p className="details-date">
                      Déposé le : {new Date(selectedApp.submittedAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>

                <div className="details-section property-details-row">
                  <h5>Bien recherché</h5>
                  <p className="propertyName-highlight">🏡 {selectedApp.propertyName}</p>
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
                      <span className="financial-value">{selectedApp.monthlyIncome} € / mois</span>
                    </div>
                  </div>
                </div>

                {selectedApp.comment && (
                  <div className="details-section candidate-message">
                    <h5>Message du candidat</h5>
                    <p className="message-bubble-style">"{selectedApp.comment}"</p>
                  </div>
                )}

                <div className="details-section candidate-documents-list">
                  <h5>Pièces justificatives ({selectedApp.documents.length})</h5>
                  <div className="docs-download-grid">
                    {selectedApp.documents.map((doc) => (
                      <div key={doc.id} className="doc-download-item">
                        <div className="doc-item-info">
                          <span className="doc-icon-style">📄</span>
                          <div className="doc-item-texts">
                            <span className="doc-title-style" title={doc.name}>
                              {doc.name}
                            </span>
                            <span className="doc-meta-style">
                              {getDocCategoryLabel(doc.category)} • {doc.size}
                            </span>
                          </div>
                        </div>
                        <button
                          className="doc-preview-download-btn"
                          title="Télécharger la pièce"
                          onClick={() => alert(`Téléchargement de ${doc.name} simulé avec succès.`)}
                        >
                          📥
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedApp.status === 'pending' && (
                  <div className="details-action-buttons">
                    <button
                      className="btn-action-accept"
                      onClick={() => handleUpdateStatus(selectedApp.id, 'accepted')}
                    >
                      ✓ Accepter le dossier
                    </button>
                    <button
                      className="btn-action-reject"
                      onClick={() => handleUpdateStatus(selectedApp.id, 'rejected')}
                    >
                      ✕ Refuser le dossier
                    </button>
                  </div>
                )}
                {selectedApp.status !== 'pending' && (
                  <div className="details-action-completed">
                    <span className={`status-summary-text ${getStatusClass(selectedApp.status)}`}>
                      Dossier traité : candidature{' '}
                      {selectedApp.status === 'accepted' ? 'acceptée' : 'refusée'}.
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="details-empty-box">
                <span className="empty-icon-details">📂</span>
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

  // --- RENDER TENANT / CANDIDATE VIEW ---
  const myApplications = applications.filter(
    (app) => app.tenantEmail.toLowerCase() === user.email.toLowerCase(),
  );

  return (
    <div className="candidate-portal-container-style">
      <div className="candidate-portal-grid-layout">
        {/* Left Column: Form */}
        <div className="candidate-form-card">
          <h3 className="portal-section-title">Soumettre un dossier de location</h3>
          <p className="portal-section-desc">
            Constituez votre dossier de location en renseignant vos revenus et en chargeant les
            justificatifs exigés.
          </p>

          {submitSuccess && (
            <div className="candidate-banner-success">
              ✓ Votre dossier a été soumis avec succès au propriétaire ! Vous pouvez suivre son
              statut en temps réel.
            </div>
          )}

          {formError && <div className="candidate-banner-error">⚠️ {formError}</div>}

          <form onSubmit={handleFormSubmit} className="portal-candidate-form">
            <div className="form-group-item">
              <label htmlFor="property-select">Bien immobilier convoité *</label>
              <select
                id="property-select"
                className="form-input-element"
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
              >
                <option value="">-- Sélectionnez un appartement/maison libre --</option>
                {availableProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.monthlyRent + p.charges} €/mois cc ({p.address})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-two-columns">
              <div className="form-group-item">
                <label htmlFor="input-occupation">Profession / Situation *</label>
                <input
                  id="input-occupation"
                  type="text"
                  placeholder="Ex: CDI Ingénieur, Étudiant..."
                  className="form-input-element"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                />
              </div>

              <div className="form-group-item">
                <label htmlFor="input-income">Revenus nets mensuels (€) *</label>
                <input
                  id="input-income"
                  type="number"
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
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

            <div className="form-attachments-section">
              <h4 className="attachments-title">
                Pièces justificatives obligatoires (PDF, JPG, PNG)
              </h4>

              <div className="attachments-upload-grid">
                {/* 1. Identity Document */}
                <div className="upload-box-wrapper">
                  <span className="upload-box-label">Pièce d'identité *</span>
                  {uploadedFiles['identity'] ? (
                    <div className="uploaded-file-row">
                      <span className="file-name-span" title={uploadedFiles['identity'].name}>
                        {uploadedFiles['identity'].name}
                      </span>
                      <button
                        type="button"
                        className="btn-remove-attachment"
                        onClick={() => handleRemoveFile('identity')}
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <label className="upload-box-dropzone">
                      <span className="dropzone-plus">+</span>
                      <span className="dropzone-text">Charger pièce</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="file-hidden-input"
                        onChange={(e) => handleFileChange('identity', e)}
                      />
                    </label>
                  )}
                </div>

                {/* 2. Residence Document */}
                <div className="upload-box-wrapper">
                  <span className="upload-box-label">Justificatif de domicile *</span>
                  {uploadedFiles['residence'] ? (
                    <div className="uploaded-file-row">
                      <span className="file-name-span" title={uploadedFiles['residence'].name}>
                        {uploadedFiles['residence'].name}
                      </span>
                      <button
                        type="button"
                        className="btn-remove-attachment"
                        onClick={() => handleRemoveFile('residence')}
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <label className="upload-box-dropzone">
                      <span className="dropzone-plus">+</span>
                      <span className="dropzone-text">Charger justificatif</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="file-hidden-input"
                        onChange={(e) => handleFileChange('residence', e)}
                      />
                    </label>
                  )}
                </div>

                {/* 3. Professional Document */}
                <div className="upload-box-wrapper">
                  <span className="upload-box-label">Contrat de travail</span>
                  {uploadedFiles['professional'] ? (
                    <div className="uploaded-file-row">
                      <span className="file-name-span" title={uploadedFiles['professional'].name}>
                        {uploadedFiles['professional'].name}
                      </span>
                      <button
                        type="button"
                        className="btn-remove-attachment"
                        onClick={() => handleRemoveFile('professional')}
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <label className="upload-box-dropzone">
                      <span className="dropzone-plus">+</span>
                      <span className="dropzone-text">Attestation / Contrat</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="file-hidden-input"
                        onChange={(e) => handleFileChange('professional', e)}
                      />
                    </label>
                  )}
                </div>

                {/* 4. Tax Document */}
                <div className="upload-box-wrapper">
                  <span className="upload-box-label">Dernier avis d'imposition</span>
                  {uploadedFiles['tax'] ? (
                    <div className="uploaded-file-row">
                      <span className="file-name-span" title={uploadedFiles['tax'].name}>
                        {uploadedFiles['tax'].name}
                      </span>
                      <button
                        type="button"
                        className="btn-remove-attachment"
                        onClick={() => handleRemoveFile('tax')}
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <label className="upload-box-dropzone">
                      <span className="dropzone-plus">+</span>
                      <span className="dropzone-text">Avis d'imposition</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="file-hidden-input"
                        onChange={(e) => handleFileChange('tax', e)}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            <button type="submit" className="btn-submit-candidate-form">
              Envoyer ma candidature
            </button>
          </form>
        </div>

        {/* Right Column: Tracking list */}
        <div className="candidate-tracking-pane">
          <h3 className="portal-section-title">Suivi de mes candidatures</h3>
          <p className="portal-section-desc">
            Retrouvez ci-dessous le statut de vos dossiers déposés auprès des bailleurs.
          </p>

          {myApplications.length === 0 ? (
            <div className="empty-tracking-box">
              <span className="empty-icon-tracking">✉️</span>
              <p>Vous n'avez soumis aucun dossier de location pour le moment.</p>
            </div>
          ) : (
            <div className="tracking-cards-stack">
              {myApplications.map((app) => (
                <div key={app.id} className="tracking-status-card">
                  <div className="tracking-card-header">
                    <h4>{app.propertyName}</h4>
                    <span className={`cand-badge ${getStatusClass(app.status)}`}>
                      {getStatusLabel(app.status)}
                    </span>
                  </div>

                  <div className="tracking-card-details-grid">
                    <div className="grid-cell">
                      <span className="cell-lbl">Profession déclarée</span>
                      <span className="cell-val">{app.occupation}</span>
                    </div>
                    <div className="grid-cell">
                      <span className="cell-lbl">Revenus déclarés</span>
                      <span className="cell-val">{app.monthlyIncome} €/mois</span>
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
                    <div className="docs-badge-row">
                      {app.documents.map((doc) => (
                        <span key={doc.id} className="doc-mini-badge" title={doc.name}>
                          📄 {getDocCategoryLabel(doc.category)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
