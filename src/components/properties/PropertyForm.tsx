import React, { useState, useEffect, useRef } from 'react';
import { Icon, type IconName } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import type {
  Property,
  PropertyFile,
  PropertyFileKind,
  PropertyStatus,
} from '../../types/property';
import {
  deletePropertyFile,
  formatFileSize,
  kindForFile,
  uploadPropertyFiles,
  validatePropertyFiles,
} from '../../services/propertyService';
import { getApiErrorMessage } from '../../services/apiError';
import { useApiFileUrl } from '../../hooks/useApiFileUrl';
import './PropertyForm.css';

interface PropertyFormProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * Enregistre le bien (création ou modification) et renvoie la version de
   * l'API ; le formulaire y envoie ensuite les fichiers ajoutés.
   */
  onSave: (property: Property) => Promise<Property | void> | void;
  /** Bien et fichiers enregistrés : le formulaire peut être fermé. */
  onSaved?: (property: Property) => void;
  property: Property | null; // null for Create, Property for Edit
}

/** Fichier choisi, envoyé à l'API à l'enregistrement du bien. */
interface PendingFile {
  id: string;
  file: File;
  kind: PropertyFileKind;
  /** Aperçu local des images */
  previewUrl?: string;
  /** Avancement de l'envoi en cours, en pourcentage */
  progress: number | null;
}

const KIND_ICON: Record<PropertyFileKind, IconName> = { photo: 'image', document: 'doc' };

function SavedFileThumb({ file }: { file: PropertyFile }) {
  const { url } = useApiFileUrl(file.kind === 'photo' ? file.url : null);
  return url ? (
    <img src={url} alt="" className="file-thumb" />
  ) : (
    <span className="file-icon" aria-hidden="true">
      <Icon name={KIND_ICON[file.kind]} size={20} />
    </span>
  );
}

function getDpeKwh(letter: string): number {
  switch (letter) {
    case 'A':
      return 45;
    case 'B':
      return 80;
    case 'C':
      return 120;
    case 'D':
      return 185;
    case 'E':
      return 240;
    case 'F':
      return 350;
    case 'G':
      return 490;
    default:
      return 150;
  }
}

/**
 * Statuts modifiables à la main. « Occupé » découle d'un bail en cours : il
 * est posé à la création du bail et levé à sa résiliation.
 */
const EDITABLE_STATUSES: PropertyStatus[] = ['libre', 'travaux'];

export default function PropertyForm({
  isOpen,
  onClose,
  onSave,
  onSaved,
  property,
}: PropertyFormProps) {
  const isEditMode = !!property;
  const isOccupied = property?.status === 'occupé';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef<PendingFile[]>([]);

  // Form states
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<PropertyStatus>('libre');
  const [listed, setListed] = useState(false);
  const [monthlyRent, setMonthlyRent] = useState('');
  const [charges, setCharges] = useState('');
  const [deposit, setDeposit] = useState('');
  const [dpe, setDpe] = useState('D');

  // Fichiers : ceux déjà enregistrés, ceux à retirer et ceux à envoyer
  const [savedFiles, setSavedFiles] = useState<PropertyFile[]>([]);
  const [removedFileIds, setRemovedFileIds] = useState<string[]>([]);
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Bien déjà créé lors d'un envoi interrompu : on le complète au lieu d'en recréer un. */
  const [savedId, setSavedId] = useState<string | null>(null);

  pendingRef.current = pendingFiles;
  // Les aperçus locaux sont libérés quand le formulaire disparaît.
  useEffect(
    () => () => {
      pendingRef.current.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    },
    [],
  );

  // Errors state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Reset form when modal opens / property changes
  useEffect(() => {
    if (isOpen) {
      if (property) {
        setName(property.name);
        setAddress(property.address);
        setDescription(property.description);
        setStatus(property.status);
        setListed(property.listed ?? false);
        setMonthlyRent(String(property.monthlyRent));
        setCharges(String(property.charges));
        setDeposit(String(property.deposit));
        const dpeLetter = property.dpe ? property.dpe.charAt(0).toUpperCase() : 'D';
        setDpe(dpeLetter);
        setSavedFiles(property.files ?? []);
      } else {
        setName('');
        setAddress('');
        setDescription('');
        setStatus('libre');
        setListed(false);
        setMonthlyRent('');
        setCharges('');
        setDeposit('');
        setDpe('D');
        setSavedFiles([]);
      }
      pendingRef.current.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
      setPendingFiles([]);
      setRemovedFileIds([]);
      setFileError('');
      setSubmitError('');
      setSavedId(null);
      setErrors({});
      setTouched({});
    }
  }, [isOpen, property]);

  // Field validation rules
  const validateField = (fieldName: string, value: string): string => {
    switch (fieldName) {
      case 'name':
        if (!value.trim()) return 'Le nom du bien est requis.';
        if (value.trim().length < 3) return 'Le nom doit contenir au moins 3 caractères.';
        return '';
      case 'address':
        if (!value.trim()) return "L'adresse est requise.";
        if (value.trim().length < 5) return "L'adresse doit contenir au moins 5 caractères.";
        return '';
      case 'description':
        if (!value.trim()) return 'La description est requise.';
        return '';
      case 'monthlyRent':
        if (!value) return 'Le loyer est requis.';
        const rentNum = parseFloat(value);
        if (isNaN(rentNum) || rentNum <= 0)
          return 'Le loyer doit être un nombre strictement positif.';
        return '';
      case 'charges':
        if (!value) return 'Les charges sont requises.';
        const chargesNum = parseFloat(value);
        if (isNaN(chargesNum) || chargesNum < 0)
          return 'Les charges doivent être supérieures ou égales à 0.';
        return '';
      case 'deposit':
        if (!value) return 'Le dépôt de garantie est requis.';
        const depositNum = parseFloat(value);
        if (isNaN(depositNum) || depositNum < 0)
          return 'Le dépôt de garantie doit être supérieur ou égal à 0.';
        return '';
      default:
        return '';
    }
  };

  // Run validation on value change if field is touched
  const handleFieldChange = (fieldName: string, value: string) => {
    if (touched[fieldName]) {
      const errorMsg = validateField(fieldName, value);
      setErrors((prev) => ({ ...prev, [fieldName]: errorMsg }));
    }
  };

  // Run validation on field blur (focus lost)
  const handleFieldBlur = (fieldName: string, value: string) => {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const errorMsg = validateField(fieldName, value);
    setErrors((prev) => ({ ...prev, [fieldName]: errorMsg }));
  };

  // Revalidate everything on submit
  const validateForm = (): boolean => {
    const fieldsToValidate = [
      { name: 'name', value: name },
      { name: 'address', value: address },
      { name: 'description', value: description },
      { name: 'monthlyRent', value: monthlyRent },
      { name: 'charges', value: charges },
      { name: 'deposit', value: deposit },
    ];

    const newErrors: Record<string, string> = {};
    let isValid = true;

    fieldsToValidate.forEach((f) => {
      const errorMsg = validateField(f.name, f.value);
      if (errorMsg) {
        newErrors[f.name] = errorMsg;
        isValid = false;
      }
    });

    setErrors(newErrors);
    // Mark all as touched
    const touchedAll: Record<string, boolean> = {};
    fieldsToValidate.forEach((f) => {
      touchedAll[f.name] = true;
    });
    setTouched(touchedAll);

    return isValid;
  };

  // Form submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validateForm()) return;

    const savedProperty: Property = {
      id: savedId || property?.id || '',
      name,
      address,
      description,
      status,
      // Seul un bien libre peut être proposé aux candidats.
      listed: status === 'libre' && listed,
      monthlyRent: parseFloat(monthlyRent),
      charges: parseFloat(charges),
      deposit: parseFloat(deposit),
      dpe: `${dpe} (${getDpeKwh(dpe)} kWh/m².an)`,
      addedDate: property?.addedDate || new Date().toISOString(),
      // Photos externes conservées ; les fichiers déposés sont envoyés à part.
      imageUrl: property?.imageUrl,
      photos: property?.photos,
      history: property?.history || [
        {
          id: `hist-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          type: 'tenant',
          title: 'Création du bien',
          description: 'Le bien immobilier a été enregistré sur la plateforme.',
        },
      ],
      comparisons: property?.comparisons || [],
      coordinates: property?.coordinates,
      // Bail en cours : informations tenues par le bail, pas par ce formulaire.
      tenantName: property?.tenantName,
      leaseStart: property?.leaseStart,
      leaseDuration: property?.leaseDuration,
    };

    setIsSubmitting(true);
    setSubmitError('');
    let saved: Property | void;
    try {
      saved = await onSave(savedProperty);
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, "Une erreur est survenue lors de l'enregistrement."));
      setIsSubmitting(false);
      return;
    }
    if (!saved) {
      setIsSubmitting(false);
      return;
    }

    const propertyId = saved.id;
    setSavedId(propertyId);
    let latest: Property = saved;
    try {
      for (const fileId of removedFileIds) {
        await deletePropertyFile(propertyId, fileId).catch((err: unknown) => {
          // Déjà supprimé ailleurs : le résultat attendu est atteint.
          if ((err as { response?: { status?: number } }).response?.status !== 404) throw err;
        });
      }
      setRemovedFileIds([]);

      for (const kind of ['photo', 'document'] as PropertyFileKind[]) {
        const batch = pendingRef.current.filter((f) => f.kind === kind);
        if (batch.length === 0) continue;
        const ids = new Set(batch.map((f) => f.id));
        latest = await uploadPropertyFiles(
          propertyId,
          kind,
          batch.map((f) => f.file),
          (progress) =>
            setPendingFiles((prev) => prev.map((f) => (ids.has(f.id) ? { ...f, progress } : f))),
        );
        batch.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
        setPendingFiles((prev) => prev.filter((f) => !ids.has(f.id)));
        setSavedFiles(latest.files ?? []);
      }
    } catch (err) {
      setPendingFiles((prev) => prev.map((f) => ({ ...f, progress: null })));
      setSubmitError(
        `Le bien est enregistré, mais certains fichiers n’ont pas pu être envoyés : ${getApiErrorMessage(
          err,
          'erreur réseau.',
        )} Corrigez la liste puis enregistrez à nouveau.`,
      );
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(false);
    onSaved?.(latest);
  };

  /** Fichiers d'un type déjà sur le bien ou en attente d'envoi. */
  const countOfKind = (kind: PropertyFileKind) =>
    savedFiles.filter((f) => f.kind === kind && !removedFileIds.includes(f.id)).length +
    pendingFiles.filter((f) => f.kind === kind).length;

  // Upload handler logic : les fichiers sont vérifiés tout de suite, envoyés à l'enregistrement.
  const handleFilesAdded = (filesList: FileList | File[]) => {
    const files = Array.from(filesList);
    const unsupported = files.find((file) => kindForFile(file) === null);
    if (unsupported) {
      setFileError(`« ${unsupported.name} » n’est ni une image (JPEG, PNG, WebP) ni un PDF.`);
      return;
    }

    for (const kind of ['photo', 'document'] as PropertyFileKind[]) {
      const ofKind = files.filter((file) => kindForFile(file) === kind);
      const problem = ofKind.length ? validatePropertyFiles(kind, ofKind, countOfKind(kind)) : null;
      if (problem) {
        setFileError(problem);
        return;
      }
    }

    setFileError('');
    setPendingFiles((prev) => [
      ...prev,
      ...files.map((file) => {
        const kind = kindForFile(file) as PropertyFileKind;
        return {
          id: `pending-${Date.now()}-${Math.random()}`,
          file,
          kind,
          previewUrl: kind === 'photo' ? URL.createObjectURL(file) : undefined,
          progress: null,
        };
      }),
    ]);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesAdded(e.dataTransfer.files);
    }
  };

  const removePendingFile = (fileId: string) => {
    setPendingFiles((prev) => {
      const removed = prev.find((f) => f.id === fileId);
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((f) => f.id !== fileId);
    });
  };

  const visibleSavedFiles = savedFiles.filter((f) => !removedFileIds.includes(f.id));

  const footerActions = (
    <>
      <Button variant="outline" type="button" onClick={onClose}>
        Annuler
      </Button>
      <Button variant="primary" type="submit" onClick={handleSubmit} disabled={isSubmitting}>
        {isSubmitting
          ? pendingFiles.length > 0
            ? 'Envoi des fichiers…'
            : 'Enregistrement…'
          : isEditMode
            ? 'Enregistrer les modifications'
            : 'Créer le bien'}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Modifier la fiche du bien' : 'Ajouter un nouveau bien'}
      footer={footerActions}
    >
      <form onSubmit={handleSubmit} className="property-form-element" noValidate>
        {submitError && (
          <div className="form-submit-error" role="alert">
            <Icon name="alert" size={16} /> {submitError}
          </div>
        )}
        {/* Step 1: General Info */}
        <fieldset className="form-section">
          <legend className="form-section-title">Informations Générales</legend>
          <div className="form-field-group">
            <Input
              label="Nom du bien"
              placeholder="ex: Appartement T3 centre-ville"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                handleFieldChange('name', e.target.value);
              }}
              onBlur={(e) => handleFieldBlur('name', e.target.value)}
              error={errors.name}
              required
            />
            <Input
              label="Adresse postale"
              placeholder="ex: 24 Rue de la République, 75011 Paris"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                handleFieldChange('address', e.target.value);
              }}
              onBlur={(e) => handleFieldBlur('address', e.target.value)}
              error={errors.address}
              required
            />
          </div>
          <div style={{ marginTop: 'var(--spacing-md)' }}>
            <label
              className="ui-input-label"
              style={{
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: errors.description ? 'var(--color-danger)' : 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                display: 'block',
                marginBottom: 'var(--spacing-xs)',
              }}
            >
              Description détaillée
            </label>
            <textarea
              className={`form-textarea ${errors.description ? 'form-textarea--error' : ''}`}
              placeholder="Décrivez l'état général, l'aménagement du bien, etc..."
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                handleFieldChange('description', e.target.value);
              }}
              onBlur={(e) => handleFieldBlur('description', e.target.value)}
              rows={3}
              required
            />
            {errors.description && (
              <span
                className="ui-input-error-msg"
                style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--color-danger)',
                  marginTop: '2px',
                  display: 'block',
                }}
              >
                <Icon name="alert" size={16} /> {errors.description}
              </span>
            )}
          </div>
        </fieldset>

        {/* Step 2: Financial & Technical Details */}
        <fieldset className="form-section">
          <legend className="form-section-title">Détails Financiers & DPE</legend>
          <div className="form-grid-three">
            <Input
              label="Loyer mensuel HC (€)"
              type="number"
              min="0"
              placeholder="1200"
              value={monthlyRent}
              onChange={(e) => {
                setMonthlyRent(e.target.value);
                handleFieldChange('monthlyRent', e.target.value);
              }}
              onBlur={(e) => handleFieldBlur('monthlyRent', e.target.value)}
              error={errors.monthlyRent}
              required
            />
            <Input
              label="Charges mensuelles (€)"
              type="number"
              min="0"
              placeholder="100"
              value={charges}
              onChange={(e) => {
                setCharges(e.target.value);
                handleFieldChange('charges', e.target.value);
              }}
              onBlur={(e) => handleFieldBlur('charges', e.target.value)}
              error={errors.charges}
              required
            />
            <Input
              label="Dépôt de garantie (€)"
              type="number"
              min="0"
              placeholder="1200"
              value={deposit}
              onChange={(e) => {
                setDeposit(e.target.value);
                handleFieldChange('deposit', e.target.value);
              }}
              onBlur={(e) => handleFieldBlur('deposit', e.target.value)}
              error={errors.deposit}
              required
            />
          </div>

          <div
            style={{
              marginTop: 'var(--spacing-md)',
              display: 'grid',
              gridTemplateColumns: '1fr 2fr',
              gap: 'var(--spacing-md)',
              alignItems: 'center',
            }}
          >
            <div>
              <label
                htmlFor="property-dpe"
                className="ui-input-label"
                style={{
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-text-secondary)',
                  textTransform: 'uppercase',
                  display: 'block',
                  marginBottom: 'var(--spacing-xs)',
                }}
              >
                Classe Énergétique (DPE)
              </label>
              <select
                id="property-dpe"
                className="form-select"
                value={dpe}
                onChange={(e) => setDpe(e.target.value)}
              >
                {['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((letter) => (
                  <option key={letter} value={letter}>
                    Classe {letter} ({getDpeKwh(letter)} kWh/m²)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="ui-input-label"
                style={{
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-text-secondary)',
                  textTransform: 'uppercase',
                  display: 'block',
                  marginBottom: 'var(--spacing-xs)',
                }}
              >
                Statut actuel
              </label>
              {isOccupied ? (
                <p className="status-occupied-note">
                  <strong>Occupé</strong> — bail en cours
                  {property?.tenantName ? ` (${property.tenantName})` : ''}. Le statut suit le bail
                  : résiliez-le depuis la page Locataires pour libérer le bien.
                </p>
              ) : (
                <div className="status-radio-group">
                  {EDITABLE_STATUSES.map((s) => (
                    <label
                      key={s}
                      className={`status-radio-label ${status === s ? 'status-radio-label--active' : ''}`}
                    >
                      <input
                        type="radio"
                        name="status"
                        value={s}
                        checked={status === s}
                        onChange={() => setStatus(s)}
                        className="status-radio-input"
                      />
                      {s === 'libre' ? 'Libre' : 'En travaux'}
                    </label>
                  ))}
                </div>
              )}
              {status === 'libre' && (
                <label className="listing-toggle">
                  <input
                    type="checkbox"
                    checked={listed}
                    onChange={(e) => setListed(e.target.checked)}
                  />
                  <span>
                    Publier l&apos;annonce : les candidats peuvent déposer un dossier pour ce bien
                  </span>
                </label>
              )}
            </div>
          </div>
        </fieldset>

        {/* Step 4: File Upload & Attachments */}
        <fieldset className="form-section">
          <legend className="form-section-title">Photos & Documents</legend>
          <div
            className={`file-dropzone ${isDragging ? 'file-dropzone--dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Ajouter des photos ou des documents. Cliquez ou déposez des fichiers."
            aria-describedby="property-files-hint"
          >
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleFilesAdded(e.target.files);
                }
                e.target.value = '';
              }}
            />
            <span className="dropzone-icon" aria-hidden="true">
              <Icon name="upload" size={22} />
            </span>
            <p className="dropzone-text">
              <strong>Glissez-déposez</strong> des fichiers ici ou <strong>cliquez</strong> pour en
              sélectionner.
            </p>
            <span className="dropzone-sub" id="property-files-hint">
              Images JPEG, PNG ou WebP pour la galerie, PDF pour le coffre-fort — 5 Mo maximum par
              fichier
            </span>
          </div>

          {fileError && (
            <p className="file-error" role="alert">
              <Icon name="alert" size={16} /> {fileError}
            </p>
          )}

          {(visibleSavedFiles.length > 0 || pendingFiles.length > 0) && (
            <ul className="uploaded-files-list" aria-label="Fichiers du bien">
              {visibleSavedFiles.map((file) => (
                <li key={file.id} className="uploaded-file-item">
                  <SavedFileThumb file={file} />
                  <div className="file-info-container">
                    <div className="file-name-row">
                      <span className="file-name">{file.name}</span>
                      <span className="file-size">{formatFileSize(file.size)}</span>
                    </div>
                    <span className="file-status-success">
                      <Icon name="check" size={16} /> {file.kind === 'photo' ? 'Photo' : 'Document'}{' '}
                      enregistré
                      {file.kind === 'photo' ? 'e' : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="file-delete-btn"
                    onClick={() => setRemovedFileIds((prev) => [...prev, file.id])}
                    disabled={isSubmitting}
                    aria-label={`Retirer le fichier ${file.name}`}
                  >
                    <Icon name="close" size={22} />
                  </button>
                </li>
              ))}
              {pendingFiles.map((file) => (
                <li key={file.id} className="uploaded-file-item">
                  {file.previewUrl ? (
                    <img src={file.previewUrl} alt="" className="file-thumb" />
                  ) : (
                    <span className="file-icon" aria-hidden="true">
                      <Icon name={KIND_ICON[file.kind]} size={20} />
                    </span>
                  )}
                  <div className="file-info-container">
                    <div className="file-name-row">
                      <span className="file-name">{file.file.name}</span>
                      <span className="file-size">{formatFileSize(file.file.size)}</span>
                    </div>
                    {file.progress !== null ? (
                      <div
                        className="file-progress-track"
                        role="progressbar"
                        aria-label={`Envoi de ${file.file.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={file.progress}
                      >
                        <div
                          className="file-progress-fill"
                          style={{ width: `${file.progress}%` }}
                        />
                      </div>
                    ) : (
                      <span className="file-status-pending">
                        {file.kind === 'photo' ? 'Photo' : 'Document'} envoyé
                        {file.kind === 'photo' ? 'e' : ''} à l’enregistrement
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="file-delete-btn"
                    onClick={() => removePendingFile(file.id)}
                    disabled={isSubmitting}
                    aria-label={`Retirer le fichier ${file.file.name}`}
                  >
                    <Icon name="close" size={22} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {removedFileIds.length > 0 && (
            <p className="file-status-pending" role="status">
              {removedFileIds.length} fichier(s) retiré(s) à l’enregistrement.
            </p>
          )}
        </fieldset>
      </form>
    </Modal>
  );
}
