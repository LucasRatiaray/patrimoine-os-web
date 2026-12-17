import { useState, useEffect, useCallback } from 'react';
import { Icon } from '../../ui/Icon';
import type { User } from '../../../types/api';
import type {
  Incident,
  IncidentStatus,
  IncidentCategory,
  IncidentUrgency,
} from '../../../types/incident';
import type { PortalLease } from '../../../types/tenantPortal';
import {
  fetchIncidents,
  createIncident,
  updateIncidentStatus,
  uploadIncidentAttachments,
  ATTACHMENT_LIMITS,
} from '../../../services/incidentService';
import { fetchPortalOverview } from '../../../services/tenantPortalService';
import { getApiErrorMessage } from '../../../services/apiError';
import { AttachmentGallery, AttachmentPicker } from './IncidentAttachments';
import './IncidentPortal.css';

const STATUS_DISPLAY: Record<IncidentStatus, { label: string; badge: string }> = {
  nouveau: { label: 'Nouveau', badge: 'badge--new' },
  en_cours: { label: 'En cours', badge: 'badge--pending' },
  résolu: { label: 'Résolu', badge: 'badge--resolved' },
  annulé: { label: 'Annulé', badge: 'badge--cancelled' },
};

interface IncidentPortalProps {
  user: User;
}

export default function IncidentPortal({ user }: IncidentPortalProps) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'report' | 'followup'>(
    user.role === 'TENANT' ? 'report' : 'followup',
  );

  // Form states
  const [category, setCategory] = useState<IncidentCategory>('plomberie');
  const [urgency, setUrgency] = useState<IncidentUrgency>('moyenne');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reportFiles, setReportFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const isTenant = user.role === 'TENANT';

  // Baux en cours du locataire : un signalement porte sur l'un d'eux.
  const [activeLeases, setActiveLeases] = useState<PortalLease[]>([]);
  const [leaseId, setLeaseId] = useState('');

  // Search/Filters (Owner view)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'all'>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<IncidentUrgency | 'all'>('all');

  // Active / Selected incident details modal (Owner / Tenant follow up details)
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [statusComment, setStatusComment] = useState('');
  const [newStatus, setNewStatus] = useState<IncidentStatus>('en_cours');
  const [updateError, setUpdateError] = useState('');

  // Pièces jointes ajoutées après coup (incident ouvert)
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const loadIncidents = useCallback(async () => {
    try {
      setIncidents(await fetchIncidents());
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Impossible de charger les incidents.'));
    }
  }, []);

  useEffect(() => {
    void loadIncidents();
    if (isTenant) {
      fetchPortalOverview()
        .then((overview) => {
          const running = overview.leases.filter((lease) => lease.status === 'active');
          setActiveLeases(running);
          setLeaseId((current) => current || running[0]?.leaseId || '');
        })
        .catch((err) => setErrorMsg(getApiErrorMessage(err, 'Impossible de charger votre bail.')));
    }
  }, [isTenant, loadIncidents]);

  // Submit new incident (Tenant)
  const handleSubmitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    if (!leaseId) {
      setErrorMsg('Aucun bail en cours : impossible de signaler un incident.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const incident = await createIncident({
        leaseId,
        title: title.trim(),
        category,
        urgency,
        description: description.trim(),
      });

      // L'incident existe même si l'envoi des fichiers échoue : on le signale sans bloquer.
      let attachmentWarning = '';
      if (reportFiles.length > 0) {
        try {
          await uploadIncidentAttachments(incident.id, reportFiles);
        } catch (err) {
          attachmentWarning = ` Les pièces jointes n'ont pas été envoyées (${getApiErrorMessage(
            err,
            'erreur inconnue',
          )}) : vous pouvez les ajouter depuis le suivi.`;
        }
      }

      setSuccessMsg(
        `Votre incident a bien été enregistré. Votre bailleur a été prévenu par e-mail.${attachmentWarning}`,
      );
      setTitle('');
      setDescription('');
      setReportFiles([]);
      setCategory('plomberie');
      setUrgency('moyenne');
      await loadIncidents();
      setTimeout(() => {
        setSuccessMsg('');
        setActiveSubTab('followup');
      }, 3000);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, "Impossible d'enregistrer le signalement."));
    } finally {
      setSubmitting(false);
    }
  };

  // Submit timeline update (Owner / Admin)
  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncidentId) return;

    setUpdateError('');
    try {
      await updateIncidentStatus(selectedIncidentId, newStatus, statusComment.trim());
      setStatusComment('');
      await loadIncidents();
    } catch (err) {
      setUpdateError(getApiErrorMessage(err, 'Impossible de mettre à jour cet incident.'));
    }
  };

  const handleUploadAttachments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncidentId || extraFiles.length === 0) return;

    setUploading(true);
    setUploadError('');
    try {
      await uploadIncidentAttachments(selectedIncidentId, extraFiles);
      setExtraFiles([]);
      await loadIncidents();
    } catch (err) {
      setUploadError(getApiErrorMessage(err, "Impossible d'envoyer les pièces jointes."));
    } finally {
      setUploading(false);
    }
  };

  // Le locataire peut annuler un signalement tant qu'il n'est pas pris en charge.
  const handleCancelByTenant = async (incidentId: string) => {
    if (!window.confirm('Annuler ce signalement ?')) return;
    setUpdateError('');
    try {
      await updateIncidentStatus(incidentId, 'annulé', 'Signalement annulé par le locataire.');
      await loadIncidents();
    } catch (err) {
      setUpdateError(getApiErrorMessage(err, "Impossible d'annuler ce signalement."));
    }
  };

  const getStatusBadge = (status: IncidentStatus) => {
    const { label, badge } = STATUS_DISPLAY[status];
    return <span className={`incident-badge ${badge}`}>{label}</span>;
  };

  const getUrgencyBadge = (urgencyLevel: IncidentUrgency) => {
    switch (urgencyLevel) {
      case 'faible':
        return <span className="incident-badge urgency--low">Faible</span>;
      case 'moyenne':
        return <span className="incident-badge urgency--medium">Moyenne</span>;
      case 'haute':
        return <span className="incident-badge urgency--high">Haute</span>;
      case 'critique':
        return <span className="incident-badge urgency--critical">Critique</span>;
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const selectedIncident = incidents.find((inc) => inc.id === selectedIncidentId);

  // Filter incidents (mainly for owners, but applies search to tenants too)
  const filteredIncidents = incidents.filter((inc) => {
    const matchesSearch =
      inc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.tenantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.propertyName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || inc.status === statusFilter;
    const matchesUrgency = urgencyFilter === 'all' || inc.urgency === urgencyFilter;

    return matchesSearch && matchesStatus && matchesUrgency;
  });

  return (
    <div className="incident-portal-container ui-page">
      {/* Page Header */}
      <div className="incident-portal-header ui-page-head">
        <div>
          <h2 className="incident-portal-title sr-only">Gestion des Incidents & Interventions</h2>
          <p className="incident-portal-subtitle ui-page-intro">
            {user.role === 'TENANT'
              ? 'Signalez une panne ou un dysfonctionnement dans votre logement, avec photos, et suivez son traitement.'
              : 'Les incidents signalés par vos locataires : prenez-les en charge, échangez et suivez leur résolution.'}
          </p>
        </div>
      </div>

      {/* Sub-tab navigation (Tenant only, Owner goes straight to list) */}
      {user.role === 'TENANT' && (
        <div className="incident-tabs">
          <button
            type="button"
            className={`incident-tab-btn ${activeSubTab === 'report' ? 'incident-tab-btn--active' : ''}`}
            onClick={() => {
              setActiveSubTab('report');
              setSelectedIncidentId(null);
            }}
          >
            <Icon name="wrench" size={16} /> Signaler un dysfonctionnement
          </button>
          <button
            type="button"
            className={`incident-tab-btn ${activeSubTab === 'followup' ? 'incident-tab-btn--active' : ''}`}
            onClick={() => {
              setActiveSubTab('followup');
              setSelectedIncidentId(null);
            }}
          >
            <Icon name="doc" size={16} /> Suivi de mes demandes ({incidents.length})
          </button>
        </div>
      )}

      {/* 1. REPORT INCIDENT FORM VIEW (Tenant) */}
      {user.role === 'TENANT' && activeSubTab === 'report' && (
        <div className="incident-form-card">
          <h3 className="incident-card-title">Nouveau Signalement</h3>
          {successMsg && (
            <div className="incident-success-banner" role="status">
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="incident-error-banner" role="alert">
              {errorMsg}
            </div>
          )}

          {activeLeases.length === 0 ? (
            <p className="incident-no-lease">
              Aucun bail en cours n&apos;est associé à votre compte : le signalement sera possible
              dès que votre propriétaire vous aura enregistré.
            </p>
          ) : (
            <form onSubmit={handleSubmitIncident} className="incident-form">
              {activeLeases.length > 1 && (
                <div className="incident-input-group">
                  <label className="incident-label" htmlFor="incident-lease">
                    Logement concerné
                  </label>
                  <select
                    id="incident-lease"
                    className="incident-select"
                    value={leaseId}
                    onChange={(e) => setLeaseId(e.target.value)}
                  >
                    {activeLeases.map((lease) => (
                      <option key={lease.leaseId} value={lease.leaseId}>
                        {lease.propertyName} — {lease.propertyAddress}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="incident-form-row">
                {/* Category selector */}
                <div className="incident-input-group">
                  <label className="incident-label" htmlFor="incident-category">
                    Domaine / Catégorie
                  </label>
                  <select
                    id="incident-category"
                    className="incident-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                  >
                    <option value="plomberie">Plomberie (Fuite, robinet, canalisation)</option>
                    <option value="électricité">
                      Électricité (Prise, court-circuit, éclairage)
                    </option>
                    <option value="chauffage">Chauffage / Chauffe-eau</option>
                    <option value="serrurerie">
                      <Icon name="key" size={16} /> Serrurerie / Porte d'entrée
                    </option>
                    <option value="autre">Autre dysfonctionnement</option>
                  </select>
                </div>

                {/* Urgency selector */}
                <div className="incident-input-group">
                  <span className="incident-label" id="urgency-label">
                    Niveau d'urgence
                  </span>
                  <div
                    className="urgency-selector"
                    role="radiogroup"
                    aria-labelledby="urgency-label"
                  >
                    {(['faible', 'moyenne', 'haute', 'critique'] as IncidentUrgency[]).map(
                      (level) => (
                        <label
                          key={level}
                          className={`urgency-option urgency-option--${level} ${urgency === level ? 'urgency-option--selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name="urgency-radio"
                            value={level}
                            checked={urgency === level}
                            onChange={() => setUrgency(level)}
                            className="urgency-radio-input"
                          />
                          <span className="urgency-text">{level.toUpperCase()}</span>
                        </label>
                      ),
                    )}
                  </div>
                </div>
              </div>

              {/* Title */}
              <div className="incident-input-group">
                <label className="incident-label" htmlFor="incident-title">
                  Objet du signalement
                </label>
                <input
                  id="incident-title"
                  type="text"
                  className="incident-text-input"
                  placeholder="Ex: Fuite d'eau importante sous la baignoire, radiateur bruyant..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              {/* Description */}
              <div className="incident-input-group">
                <label className="incident-label" htmlFor="incident-desc">
                  Description détaillée
                </label>
                <textarea
                  id="incident-desc"
                  className="incident-textarea"
                  placeholder="Décrivez précisément le problème (quand s'est-il produit, impacts éventuels, etc.). Plus de détails facilitent l'intervention de l'artisan."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  minLength={10}
                  maxLength={3000}
                  required
                />
              </div>

              <AttachmentPicker
                id="incident-files"
                files={reportFiles}
                onChange={setReportFiles}
                disabled={submitting}
              />

              {/* Form actions */}
              <div className="incident-form-actions">
                <button type="submit" disabled={submitting} className="incident-submit-btn">
                  {submitting ? 'Enregistrement...' : 'Envoyer le signalement'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 2. INCIDENTS LIST VIEW (Both Tenant follow up and Owner review dashboard) */}
      {activeSubTab === 'followup' && (
        <div className="incident-dashboard-layout">
          {/* Incidents Sidebar List */}
          <div className="incident-list-panel">
            <h3 className="incident-panel-title">
              {user.role === 'TENANT'
                ? "Mes demandes d'intervention"
                : "Demandes d'interventions locataires"}
            </h3>

            {errorMsg && activeSubTab === 'followup' && (
              <div className="incident-error-banner" role="alert">
                {errorMsg}
              </div>
            )}

            {/* Filters (Owner/Admin only) */}
            {user.role !== 'TENANT' && (
              <div className="owner-filters-box">
                <input
                  type="text"
                  placeholder="Rechercher par locataire, bien, titre..."
                  className="owner-search-input"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />

                <div className="owner-filters-row">
                  <select
                    className="owner-filter-select"
                    aria-label="Filtrer par statut"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as IncidentStatus | 'all')}
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="nouveau">Nouveau</option>
                    <option value="en_cours">En cours</option>
                    <option value="résolu">Résolu</option>
                    <option value="annulé">Annulé</option>
                  </select>

                  <select
                    className="owner-filter-select"
                    aria-label="Filtrer par urgence"
                    value={urgencyFilter}
                    onChange={(e) => setUrgencyFilter(e.target.value as IncidentUrgency | 'all')}
                  >
                    <option value="all">Toutes urgences</option>
                    <option value="faible">Faible</option>
                    <option value="moyenne">Moyenne</option>
                    <option value="haute">Haute</option>
                    <option value="critique">Critique</option>
                  </select>
                </div>
              </div>
            )}

            {filteredIncidents.length === 0 ? (
              <div className="incidents-empty-state">Aucun incident répertorié.</div>
            ) : (
              <div className="incidents-cards-list">
                {filteredIncidents.map((inc) => (
                  <button
                    type="button"
                    key={inc.id}
                    className={`incident-card-item ${selectedIncidentId === inc.id ? 'incident-card-item--selected' : ''}`}
                    aria-pressed={selectedIncidentId === inc.id}
                    onClick={() => {
                      setSelectedIncidentId(inc.id);
                      setNewStatus(inc.status === 'nouveau' ? 'en_cours' : inc.status);
                      setUpdateError('');
                      setExtraFiles([]);
                      setUploadError('');
                    }}
                  >
                    <div className="card-item-header">
                      <span className="card-item-category">{inc.category.toUpperCase()}</span>
                      {getStatusBadge(inc.status)}
                    </div>
                    <h4 className="card-item-title">{inc.title}</h4>

                    {user.role !== 'TENANT' && (
                      <div className="card-item-tenant">
                        <Icon name="users" size={16} /> {inc.tenantName} - {inc.propertyName}
                      </div>
                    )}

                    <div className="card-item-footer">
                      {getUrgencyBadge(inc.urgency)}
                      <span className="card-item-date">{formatDate(inc.createdAt)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Incident Details Display Panel (Right Column) */}
          <div className="incident-details-panel">
            {selectedIncident ? (
              <div className="incident-details-box">
                <div className="details-header">
                  <div>
                    {getStatusBadge(selectedIncident.status)}
                    <h2 className="details-title">{selectedIncident.title}</h2>
                    <p className="details-subtitle">
                      Signalé le {formatDate(selectedIncident.createdAt)} par{' '}
                      <strong>{selectedIncident.tenantName}</strong> (
                      {selectedIncident.propertyName})
                    </p>
                  </div>
                  <div className="details-header-badges">
                    {getUrgencyBadge(selectedIncident.urgency)}
                    <span className="category-tag">{selectedIncident.category}</span>
                  </div>
                </div>

                <div className="details-section">
                  <h3 className="section-title">Description du problème</h3>
                  <p className="details-description">{selectedIncident.description}</p>
                </div>

                {/* Pièces jointes */}
                <div className="details-section">
                  <h3 className="section-title">
                    Photos et documents ({selectedIncident.attachments.length})
                  </h3>
                  {selectedIncident.attachments.length > 0 ? (
                    <AttachmentGallery attachments={selectedIncident.attachments} />
                  ) : (
                    <p className="details-description">Aucune pièce jointe.</p>
                  )}

                  {selectedIncident.status !== 'résolu' &&
                    selectedIncident.status !== 'annulé' &&
                    selectedIncident.attachments.length < ATTACHMENT_LIMITS.perIncident && (
                      <form onSubmit={handleUploadAttachments} className="attachment-upload-form">
                        <AttachmentPicker
                          id="incident-extra-files"
                          files={extraFiles}
                          onChange={setExtraFiles}
                          alreadyAttached={selectedIncident.attachments.length}
                          disabled={uploading}
                        />
                        {uploadError && (
                          <div className="incident-error-banner" role="alert">
                            {uploadError}
                          </div>
                        )}
                        {extraFiles.length > 0 && (
                          <button
                            type="submit"
                            className="attachment-upload-btn"
                            disabled={uploading}
                          >
                            {uploading
                              ? 'Envoi en cours...'
                              : `Envoyer ${extraFiles.length} fichier(s)`}
                          </button>
                        )}
                      </form>
                    )}
                </div>

                {/* Interventions stepper timeline updates */}
                <div className="details-section">
                  <h3 className="section-title">Historique des interventions</h3>
                  <div className="timeline-stepper">
                    {selectedIncident.timeline.map((evt, idx) => (
                      <div key={evt.id} className="timeline-step">
                        <div className="step-marker">
                          <span className="step-dot"></span>
                          {idx < selectedIncident.timeline.length - 1 && (
                            <span className="step-line"></span>
                          )}
                        </div>
                        <div className="step-content">
                          <div className="step-meta">
                            <span className="step-date">{formatDate(evt.date)}</span>
                            <span className="step-updater">Mis à jour par {evt.updatedBy}</span>
                          </div>
                          <p className="step-comment">{evt.comment}</p>
                          <span className="step-status">
                            Statut : <strong>{STATUS_DISPLAY[evt.status].label}</strong>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status modifier console (Owner / Admin) */}
                {updateError && (
                  <div className="incident-error-banner" role="alert">
                    {updateError}
                  </div>
                )}

                {isTenant && selectedIncident.status === 'nouveau' && (
                  <button
                    type="button"
                    className="incident-cancel-btn"
                    onClick={() => void handleCancelByTenant(selectedIncident.id)}
                  >
                    Annuler ma demande
                  </button>
                )}

                {!isTenant &&
                  (selectedIncident.status === 'résolu' ||
                    selectedIncident.status === 'annulé') && (
                    <p className="incident-closed-note">
                      Incident clos : il n&apos;est plus modifiable.
                    </p>
                  )}

                {!isTenant &&
                  selectedIncident.status !== 'résolu' &&
                  selectedIncident.status !== 'annulé' && (
                    <div className="owner-status-console">
                      <h3 className="section-title">Mettre à jour l'intervention</h3>

                      <form onSubmit={handleUpdateStatus} className="status-update-form">
                        <div className="form-row">
                          <div className="input-group">
                            <label htmlFor="new-status-select" className="console-label">
                              Nouveau Statut
                            </label>
                            <select
                              id="new-status-select"
                              className="console-select"
                              value={newStatus}
                              onChange={(e) => setNewStatus(e.target.value as IncidentStatus)}
                            >
                              <option value="en_cours">En cours (Intervention programmée)</option>
                              <option value="résolu">Résolu (Problème réparé)</option>
                              <option value="annulé">Annulé</option>
                            </select>
                          </div>
                        </div>

                        <div className="input-group">
                          <label htmlFor="console-comment" className="console-label">
                            Commentaire / Informations complémentaires
                          </label>
                          <textarea
                            id="console-comment"
                            className="console-textarea"
                            placeholder="Ex: Artisan mandaté pour passage le 30/06 à 10h. Devis validé..."
                            value={statusComment}
                            onChange={(e) => setStatusComment(e.target.value)}
                            rows={3}
                            maxLength={1000}
                          />
                        </div>

                        <button type="submit" className="console-submit-btn">
                          <Icon name="pencil" size={16} /> Enregistrer la mise à jour
                        </button>
                      </form>
                    </div>
                  )}
              </div>
            ) : (
              <div className="details-panel-empty">
                <span className="empty-details-icon">
                  <Icon name="doc" size={16} />
                </span>
                <h3>Détails du dossier</h3>
                <p>
                  Sélectionnez un incident dans la liste de gauche pour consulter l'historique et
                  les interventions.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
