import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import type { Property, PropertyStatus } from '../../types/property';
import './PropertyForm.css';

interface PropertyFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (property: Property) => void;
  property: Property | null; // null for Create, Property for Edit
}

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  progress: number;
  type: 'photo' | 'doc';
  url?: string;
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

export default function PropertyForm({ isOpen, onClose, onSave, property }: PropertyFormProps) {
  const isEditMode = !!property;
  const fileInputRef = useRef<HTMLInputElement>(null);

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
  const [tenantName, setTenantName] = useState('');
  const [leaseStart, setLeaseStart] = useState('');
  const [leaseDuration, setLeaseDuration] = useState('');

  // Upload states
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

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
        setTenantName(property.tenantName || '');
        setLeaseStart(property.leaseStart || '');
        setLeaseDuration(property.leaseDuration || '');
        const initialFiles: UploadedFile[] = [];
        if (property.photos && property.photos.length > 0) {
          property.photos.forEach((photo, idx) => {
            initialFiles.push({
              id: `file-photo-${idx}`,
              name: photo.split('/').pop() || `photo_${idx + 1}.jpg`,
              size: 1200000,
              progress: 100,
              type: 'photo',
              url: photo,
            });
          });
        } else if (property.imageUrl) {
          initialFiles.push({
            id: 'file-default',
            name: 'photo_principale.jpg',
            size: 1542000,
            progress: 100,
            type: 'photo',
            url: property.imageUrl,
          });
        }
        if (property.documents && property.documents.length > 0) {
          property.documents.forEach((doc) => {
            initialFiles.push({
              id: doc.id,
              name: doc.name,
              size: 2400000,
              progress: 100,
              type: 'doc',
              url: doc.url,
            });
          });
        }
        setUploadedFiles(initialFiles);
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
        setTenantName('');
        setLeaseStart('');
        setLeaseDuration('');
        setUploadedFiles([]);
      }
      setErrors({});
      setTouched({});
    }
  }, [isOpen, property]);

  // Field validation rules
  const validateField = (fieldName: string, value: string, currentStatus = status): string => {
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
      case 'tenantName':
        if (currentStatus === 'occupé' && !value.trim()) {
          return 'Le nom du locataire est requis pour un bien occupé.';
        }
        return '';
      case 'leaseStart':
        if (currentStatus === 'occupé' && !value) {
          return 'La date de début de bail est requise pour un bien occupé.';
        }
        return '';
      case 'leaseDuration':
        if (currentStatus === 'occupé' && !value.trim()) {
          return 'La durée du bail est requise pour un bien occupé.';
        }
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

  // Revalidate everything on submit or when status changes
  const validateForm = (currentStatus = status): boolean => {
    const fieldsToValidate = [
      { name: 'name', value: name },
      { name: 'address', value: address },
      { name: 'description', value: description },
      { name: 'monthlyRent', value: monthlyRent },
      { name: 'charges', value: charges },
      { name: 'deposit', value: deposit },
      { name: 'tenantName', value: tenantName },
      { name: 'leaseStart', value: leaseStart },
      { name: 'leaseDuration', value: leaseDuration },
    ];

    const newErrors: Record<string, string> = {};
    let isValid = true;

    fieldsToValidate.forEach((f) => {
      const errorMsg = validateField(f.name, f.value, currentStatus);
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
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    // Map current uploadedFiles back to photos array
    const updatedPhotos = uploadedFiles
      .filter((f) => f.type === 'photo' && f.progress === 100 && f.url)
      .map((f) => f.url!);

    // Fallback image url is the first photo or current imageUrl
    const imageUrl = updatedPhotos[0] || property?.imageUrl;

    // Map current uploadedFiles back to documents array
    const updatedDocs = uploadedFiles
      .filter((f) => f.type === 'doc' && f.progress === 100)
      .map((f) => ({
        id: f.id,
        name: f.name,
        size: (f.size / (1024 * 1024)).toFixed(1) + ' MB',
        addedDate: new Date().toISOString().split('T')[0],
        url: f.url,
      }));

    const savedProperty: Property = {
      id: property?.id || '',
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
      imageUrl,
      photos: updatedPhotos,
      documents: updatedDocs,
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
      ...(status === 'occupé'
        ? {
            tenantName,
            leaseStart,
            leaseDuration,
          }
        : {
            tenantName: undefined,
            leaseStart: undefined,
            leaseDuration: undefined,
          }),
    };

    onSave(savedProperty);
  };

  // Upload handler logic
  const handleFilesAdded = (filesList: FileList | File[]) => {
    const items: UploadedFile[] = Array.from(filesList).map((file) => {
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf';
      const fileUrl = isImage || isPdf ? URL.createObjectURL(file) : undefined;
      return {
        id: `file-${Date.now()}-${Math.random()}`,
        name: file.name,
        size: file.size,
        progress: 0,
        type: isImage ? 'photo' : 'doc',
        url: fileUrl,
      };
    });

    setUploadedFiles((prev) => [...prev, ...items]);

    items.forEach((item) => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += 20;
        setUploadedFiles((prev) => prev.map((f) => (f.id === item.id ? { ...f, progress } : f)));
        if (progress >= 100) {
          clearInterval(interval);
        }
      }, 200);
    });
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

  const deleteFile = (fileId: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  const footerActions = (
    <>
      <Button variant="outline" type="button" onClick={onClose}>
        Annuler
      </Button>
      <Button variant="primary" type="submit" onClick={handleSubmit}>
        {isEditMode ? 'Enregistrer les modifications' : 'Créer le bien'}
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
                ⚠️ {errors.description}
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
              <select className="form-select" value={dpe} onChange={(e) => setDpe(e.target.value)}>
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
              <div className="status-radio-group">
                {(['libre', 'occupé', 'travaux'] as PropertyStatus[]).map((s) => (
                  <label
                    key={s}
                    className={`status-radio-label ${status === s ? 'status-radio-label--active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={s}
                      checked={status === s}
                      onChange={() => {
                        setStatus(s);
                        // Clean up conditional validation errors when status changes
                        validateForm(s);
                      }}
                      className="status-radio-input"
                    />
                    {s === 'libre' ? 'Libre' : s === 'occupé' ? 'Occupé' : 'En travaux'}
                  </label>
                ))}
              </div>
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

        {/* Step 3: Conditional Lease Details */}
        {status === 'occupé' && (
          <fieldset className="form-section form-section--lease animate-slide-down">
            <legend className="form-section-title">Contrat de Location Actif</legend>
            <div className="form-grid-three">
              <Input
                label="Nom du locataire"
                placeholder="ex: Jean Valjean"
                value={tenantName}
                onChange={(e) => {
                  setTenantName(e.target.value);
                  handleFieldChange('tenantName', e.target.value);
                }}
                onBlur={(e) => handleFieldBlur('tenantName', e.target.value)}
                error={errors.tenantName}
                required
              />
              <Input
                label="Début du bail"
                type="date"
                value={leaseStart}
                onChange={(e) => {
                  setLeaseStart(e.target.value);
                  handleFieldChange('leaseStart', e.target.value);
                }}
                onBlur={(e) => handleFieldBlur('leaseStart', e.target.value)}
                error={errors.leaseStart}
                required
              />
              <Input
                label="Durée du bail"
                placeholder="ex: 3 ans (vide)"
                value={leaseDuration}
                onChange={(e) => {
                  setLeaseDuration(e.target.value);
                  handleFieldChange('leaseDuration', e.target.value);
                }}
                onBlur={(e) => handleFieldBlur('leaseDuration', e.target.value)}
                error={errors.leaseDuration}
                required
              />
            </div>
          </fieldset>
        )}

        {/* Step 4: File Upload & Attachments */}
        <fieldset className="form-section">
          <legend className="form-section-title">Photos & Documents</legend>
          <div
            className={`file-dropzone ${isDragging ? 'file-dropzone--dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            aria-label="Zone de dépôt de fichier. Cliquez ou déposez des fichiers pour les charger."
          >
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              multiple
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleFilesAdded(e.target.files);
                }
              }}
            />
            <span className="dropzone-icon">📤</span>
            <p className="dropzone-text">
              <strong>Glissez-déposez</strong> des fichiers ici ou <strong>cliquez</strong> pour en
              sélectionner.
            </p>
            <span className="dropzone-sub">Images, PDF, contrats (Max 5Mo)</span>
          </div>

          {/* Files List */}
          {uploadedFiles.length > 0 && (
            <ul className="uploaded-files-list">
              {uploadedFiles.map((file) => (
                <li key={file.id} className="uploaded-file-item">
                  <span className="file-icon">{file.type === 'photo' ? '🖼️' : '📄'}</span>
                  <div className="file-info-container">
                    <div className="file-name-row">
                      <span className="file-name">{file.name}</span>
                      <span className="file-size">{formatFileSize(file.size)}</span>
                    </div>
                    {file.progress < 100 ? (
                      <div className="file-progress-track">
                        <div
                          className="file-progress-fill"
                          style={{ width: `${file.progress}%` }}
                        />
                      </div>
                    ) : (
                      <span className="file-status-success">✓ Chargé avec succès</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="file-delete-btn"
                    onClick={() => deleteFile(file.id)}
                    aria-label={`Supprimer le fichier ${file.name}`}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </fieldset>
      </form>
    </Modal>
  );
}
