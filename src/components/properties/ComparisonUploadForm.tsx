import React, { useState, useRef, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import type { ComparisonDraft } from '../../types/property';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { ACCEPT_ATTRIBUTE, validatePropertyFiles } from '../../services/propertyService';
import { getApiErrorMessage } from '../../services/apiError';
import './PropertyForm.css'; // Reusing premium modal wrapper layout styles

interface ComparisonUploadFormProps {
  isOpen: boolean;
  onClose: () => void;
  /** Envoie le comparatif ; une erreur levée est affichée dans le formulaire. */
  onSave: (draft: ComparisonDraft) => Promise<void> | void;
}

type Side = 'before' | 'after';

const CATEGORIES = [
  'Cuisine',
  'Salle de bain',
  'Salon',
  'Chambre',
  'Façade / Extérieur',
  'Électricité',
  'Plomberie',
  'Autre',
];

export default function ComparisonUploadForm({
  isOpen,
  onClose,
  onSave,
}: ComparisonUploadFormProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Cuisine');
  const [customCategory, setCustomCategory] = useState('');
  const [date, setDate] = useState('');

  // Image files / previews
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [beforePreview, setBeforePreview] = useState<string | null>(null);
  const [afterPreview, setAfterPreview] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Drag states
  const [dragBeforeActive, setDragBeforeActive] = useState(false);
  const [dragAfterActive, setDragAfterActive] = useState(false);

  // File input refs
  const fileInputBeforeRef = useRef<HTMLInputElement>(null);
  const fileInputAfterRef = useRef<HTMLInputElement>(null);

  // Les aperçus locaux sont libérés quand ils sont remplacés ou retirés.
  useEffect(
    () => () => void (beforePreview && URL.revokeObjectURL(beforePreview)),
    [beforePreview],
  );
  useEffect(() => () => void (afterPreview && URL.revokeObjectURL(afterPreview)), [afterPreview]);

  const setImage = (type: Side, file: File | null) => {
    const preview = file ? URL.createObjectURL(file) : null;
    if (type === 'before') {
      setBeforeFile(file);
      setBeforePreview(preview);
    } else {
      setAfterFile(file);
      setAfterPreview(preview);
    }
  };

  const handleFile = (file: File, type: Side) => {
    const problem = validatePropertyFiles('photo', [file], 0);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setImage(type, file);
  };

  const resetForm = () => {
    setTitle('');
    setCategory('Cuisine');
    setCustomCategory('');
    setDate('');
    setImage('before', null);
    setImage('after', null);
    setError('');
  };

  const handleDrag = (e: React.DragEvent, type: 'before' | 'after', active: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'before') {
      setDragBeforeActive(active);
    } else {
      setDragAfterActive(active);
    }
  };

  const handleDrop = (e: React.DragEvent, type: 'before' | 'after') => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'before') {
      setDragBeforeActive(false);
    } else {
      setDragAfterActive(false);
    }

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0], type);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: Side) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0], type);
    }
    e.target.value = '';
  };

  const canSubmit = title.trim().length >= 2 && !!beforeFile && !!afterFile && !isSubmitting;

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!beforeFile || !afterFile || title.trim().length < 2) {
      setError('Indiquez un titre (2 caractères minimum) et ajoutez les deux photos.');
      return;
    }

    const finalCategory = category === 'Autre' ? customCategory.trim() || 'Autre' : category;

    setIsSubmitting(true);
    setError('');
    try {
      await onSave({
        title: title.trim(),
        category: finalCategory,
        date: date || undefined,
        before: beforeFile,
        after: afterFile,
      });
      resetForm();
    } catch (err) {
      setError(getApiErrorMessage(err, 'L’enregistrement du comparatif a échoué.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ajouter un Comparatif Avant / Après"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={!canSubmit}>
            {isSubmitting ? 'Envoi des photos…' : 'Ajouter le comparatif'}
          </Button>
        </>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="property-form-element">
        {error && (
          <div className="form-submit-error" role="alert">
            <Icon name="alert" size={16} /> {error}
          </div>
        )}
        <div className="form-field-group" style={{ gridTemplateColumns: '1fr 1fr' }}>
          {/* Title */}
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label
              htmlFor="comp-title"
              className="form-label"
              style={{
                display: 'block',
                marginBottom: '8px',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-secondary)',
              }}
            >
              Titre des travaux *
            </label>
            <input
              id="comp-title"
              type="text"
              className="form-textarea"
              style={{ height: 'auto', padding: '10px 14px' }}
              placeholder="Ex: Rénovation parquet salon"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Category Select */}
          <div className="form-group">
            <label
              htmlFor="comp-category"
              className="form-label"
              style={{
                display: 'block',
                marginBottom: '8px',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-secondary)',
              }}
            >
              Catégorie *
            </label>
            <select
              id="comp-category"
              className="form-select"
              style={{ padding: '10px 14px' }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Date */}
          <div className="form-group">
            <label
              htmlFor="comp-date"
              className="form-label"
              style={{
                display: 'block',
                marginBottom: '8px',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-secondary)',
              }}
            >
              Date de réalisation
            </label>
            <input
              id="comp-date"
              type="date"
              className="form-textarea"
              style={{ height: 'auto', padding: '10px 14px' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          {/* Custom Category Input if 'Autre' selected */}
          {category === 'Autre' && (
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label
                htmlFor="comp-custom-category"
                className="form-label"
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                Nom de la catégorie personnalisée *
              </label>
              <input
                id="comp-custom-category"
                type="text"
                className="form-textarea"
                style={{ height: 'auto', padding: '10px 14px' }}
                placeholder="Ex: Bureau"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                required
              />
            </div>
          )}

          {/* Drop Zones Container */}
          <div
            style={{
              gridColumn: 'span 2',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'var(--spacing-md)',
              marginTop: 'var(--spacing-sm)',
            }}
          >
            {/* BEFORE ZONE */}
            <div className="form-group">
              <label
                className="form-label"
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                Photo : Avant *
              </label>
              <div
                role="button"
                tabIndex={0}
                aria-label={`Choisir la photo avant travaux${beforeFile ? ` (${beforeFile.name})` : ''}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputBeforeRef.current?.click();
                  }
                }}
                className={`file-dropzone ${dragBeforeActive ? 'file-dropzone--dragging' : ''}`}
                onDragEnter={(e) => handleDrag(e, 'before', true)}
                onDragOver={(e) => handleDrag(e, 'before', true)}
                onDragLeave={(e) => handleDrag(e, 'before', false)}
                onDrop={(e) => handleDrop(e, 'before')}
                onClick={() => fileInputBeforeRef.current?.click()}
                style={{ height: '160px' }}
              >
                {beforePreview ? (
                  <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                    <img
                      src={beforePreview}
                      alt="Aperçu avant"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        borderRadius: 'var(--radius-md)',
                      }}
                    />
                    <button
                      type="button"
                      className="file-delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImage('before', null);
                      }}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        background: 'var(--color-bg-card)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      aria-label="Retirer cette photo"
                    >
                      <Icon name="close" size={22} />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="dropzone-icon">
                      <Icon name="camera" size={16} />
                    </span>
                    <p className="dropzone-text">
                      <strong>Glissez-déposez</strong> l'image <strong>Avant</strong> ou cliquez.
                    </p>
                  </>
                )}
                <input
                  ref={fileInputBeforeRef}
                  type="file"
                  accept={ACCEPT_ATTRIBUTE.photo}
                  onChange={(e) => handleFileChange(e, 'before')}
                  aria-label="Photo avant travaux"
                  style={{ display: 'none' }}
                />
              </div>
            </div>

            {/* AFTER ZONE */}
            <div className="form-group">
              <label
                className="form-label"
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                Photo : Après *
              </label>
              <div
                role="button"
                tabIndex={0}
                aria-label={`Choisir la photo après travaux${afterFile ? ` (${afterFile.name})` : ''}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputAfterRef.current?.click();
                  }
                }}
                className={`file-dropzone ${dragAfterActive ? 'file-dropzone--dragging' : ''}`}
                onDragEnter={(e) => handleDrag(e, 'after', true)}
                onDragOver={(e) => handleDrag(e, 'after', true)}
                onDragLeave={(e) => handleDrag(e, 'after', false)}
                onDrop={(e) => handleDrop(e, 'after')}
                onClick={() => fileInputAfterRef.current?.click()}
                style={{ height: '160px' }}
              >
                {afterPreview ? (
                  <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                    <img
                      src={afterPreview}
                      alt="Aperçu après"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        borderRadius: 'var(--radius-md)',
                      }}
                    />
                    <button
                      type="button"
                      className="file-delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImage('after', null);
                      }}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        background: 'var(--color-bg-card)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      aria-label="Retirer cette photo"
                    >
                      <Icon name="close" size={22} />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="dropzone-icon">
                      <Icon name="send" size={16} />
                    </span>
                    <p className="dropzone-text">
                      <strong>Glissez-déposez</strong> l'image <strong>Après</strong> ou cliquez.
                    </p>
                  </>
                )}
                <input
                  ref={fileInputAfterRef}
                  type="file"
                  accept={ACCEPT_ATTRIBUTE.photo}
                  onChange={(e) => handleFileChange(e, 'after')}
                  aria-label="Photo après travaux"
                  style={{ display: 'none' }}
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
