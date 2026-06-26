import React, { useState, useRef } from 'react';
import type { ComparisonPhoto } from '../../types/property';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import './PropertyForm.css'; // Reusing premium modal wrapper layout styles

interface ComparisonUploadFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (comparison: Omit<ComparisonPhoto, 'id'>) => void;
}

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
  const [beforePreview, setBeforePreview] = useState<string | null>(null);
  const [afterPreview, setAfterPreview] = useState<string | null>(null);

  // Drag states
  const [dragBeforeActive, setDragBeforeActive] = useState(false);
  const [dragAfterActive, setDragAfterActive] = useState(false);

  // File input refs
  const fileInputBeforeRef = useRef<HTMLInputElement>(null);
  const fileInputAfterRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File, type: 'before' | 'after') => {
    if (!file.type.startsWith('image/')) {
      alert('Veuillez déposer un fichier image valide.');
      return;
    }
    const url = URL.createObjectURL(file);
    if (type === 'before') {
      setBeforePreview(url);
    } else {
      setAfterPreview(url);
    }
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'before' | 'after') => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0], type);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim() || !beforePreview || !afterPreview) {
      alert('Veuillez remplir le titre et téléverser les deux images.');
      return;
    }

    const finalCategory = category === 'Autre' ? customCategory.trim() || 'Autre' : category;

    onSave({
      title: title.trim(),
      category: finalCategory,
      beforeUrl: beforePreview,
      afterUrl: afterPreview,
      date: date || new Date().toISOString().split('T')[0],
    });

    // Reset form states
    setTitle('');
    setCategory('Cuisine');
    setCustomCategory('');
    setDate('');
    setBeforePreview(null);
    setAfterPreview(null);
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
          <Button
            onClick={() => handleSubmit()}
            disabled={!title.trim() || !beforePreview || !afterPreview}
          >
            Ajouter le comparatif
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="property-form-element">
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
                        setBeforePreview(null);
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
                      aria-label="Supprimer la photo"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="dropzone-icon">📸</span>
                    <p className="dropzone-text">
                      <strong>Glissez-déposez</strong> l'image <strong>Avant</strong> ou cliquez.
                    </p>
                  </>
                )}
                <input
                  ref={fileInputBeforeRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'before')}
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
                        setAfterPreview(null);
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
                      aria-label="Supprimer la photo"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="dropzone-icon">✨</span>
                    <p className="dropzone-text">
                      <strong>Glissez-déposez</strong> l'image <strong>Après</strong> ou cliquez.
                    </p>
                  </>
                )}
                <input
                  ref={fileInputAfterRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'after')}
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
