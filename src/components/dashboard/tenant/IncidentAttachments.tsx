import { useEffect, useState } from 'react';
import { Icon } from '../../ui/Icon';
import type { IncidentAttachment } from '../../../types/incident';
import {
  ATTACHMENT_LIMITS,
  fetchAttachmentBlob,
  formatFileSize,
  validateAttachments,
} from '../../../services/incidentService';
import { getApiErrorMessage } from '../../../services/apiError';

/** URL locale (blob) d'un fichier, libérée quand le composant disparaît. */
function useObjectUrl(source: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!source) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(source);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [source]);

  return url;
}

function AttachmentThumb({ attachment }: { attachment: IncidentAttachment }) {
  const isImage = attachment.mimeType.startsWith('image/');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  const url = useObjectUrl(blob);

  // Les images sont chargées tout de suite pour l'aperçu, les PDF au clic.
  useEffect(() => {
    if (!isImage) return;
    let cancelled = false;
    fetchAttachmentBlob(attachment.url)
      .then((data) => !cancelled && setBlob(data))
      .catch(() => !cancelled && setError('Aperçu indisponible'));
    return () => {
      cancelled = true;
    };
  }, [attachment.url, isImage]);

  const downloadPdf = async () => {
    setError('');
    try {
      const data = await fetchAttachmentBlob(attachment.url);
      const objectUrl = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = attachment.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Téléchargement impossible.'));
    }
  };

  const caption = `${attachment.name} — ${formatFileSize(attachment.size)}, ajouté par ${attachment.uploadedBy}`;

  if (!isImage) {
    return (
      <button
        type="button"
        className="details-attachment-thumb details-attachment-thumb--file"
        onClick={() => void downloadPdf()}
        title={caption}
        aria-label={`Télécharger ${attachment.name}`}
      >
        <span className="thumb-file-icon" aria-hidden="true">
          <Icon name="doc" size={22} />
        </span>
        <span className="thumb-file-name">{attachment.name}</span>
        <span className="thumb-size">{error || formatFileSize(attachment.size)}</span>
      </button>
    );
  }

  return (
    <a
      href={url ?? undefined}
      target="_blank"
      rel="noopener noreferrer"
      className="details-attachment-thumb"
      title={caption}
      aria-label={`Ouvrir ${attachment.name}`}
    >
      {url ? (
        <img src={url} alt={attachment.name} />
      ) : (
        <span className="thumb-placeholder">{error || 'Chargement…'}</span>
      )}
      <span className="thumb-size">{formatFileSize(attachment.size)}</span>
    </a>
  );
}

export function AttachmentGallery({ attachments }: { attachments: IncidentAttachment[] }) {
  return (
    <div className="details-attachments-row">
      {attachments.map((attachment) => (
        <AttachmentThumb key={attachment.id} attachment={attachment} />
      ))}
    </div>
  );
}

function PendingFile({ file, onRemove }: { file: File; onRemove: () => void }) {
  const url = useObjectUrl(file.type.startsWith('image/') ? file : null);

  return (
    <div className="attachment-preview-card">
      {url ? (
        <img src={url} alt="" className="attachment-preview-img" />
      ) : (
        <span className="attachment-preview-img attachment-preview-icon" aria-hidden="true">
          <Icon name="doc" size={22} />
        </span>
      )}
      <div className="attachment-preview-info">
        <span className="attachment-preview-name">{file.name}</span>
        <span className="attachment-preview-size">{formatFileSize(file.size)}</span>
      </div>
      <button
        type="button"
        className="attachment-remove-btn"
        onClick={onRemove}
        aria-label={`Retirer ${file.name}`}
      >
        <Icon name="close" size={22} />
      </button>
    </div>
  );
}

interface AttachmentPickerProps {
  id: string;
  files: File[];
  onChange: (files: File[]) => void;
  /** Pièces jointes déjà présentes sur l'incident (limite par incident) */
  alreadyAttached?: number;
  disabled?: boolean;
}

/** Choix de photos ou de PDF, vérifiés avant l'envoi (type, taille, nombre). */
export function AttachmentPicker({
  id,
  files,
  onChange,
  alreadyAttached = 0,
  disabled,
}: AttachmentPickerProps) {
  const [error, setError] = useState('');

  const add = (picked: FileList | null) => {
    if (!picked || picked.length === 0) return;
    const next = [...files, ...Array.from(picked)];
    const problem = validateAttachments(next, alreadyAttached);
    setError(problem ?? '');
    if (!problem) onChange(next);
  };

  const remaining = ATTACHMENT_LIMITS.perIncident - alreadyAttached;

  return (
    <div className="incident-input-group">
      {/* Le champ est dans le libellé : la zone entière est cliquable et focusable au clavier. */}
      <label className="upload-dropzone">
        <span className="upload-icon" aria-hidden="true">
          <Icon name="doc" size={22} />
        </span>
        <span className="upload-text">Ajouter des photos ou des PDF</span>
        <span className="upload-subtext">
          JPEG, PNG, WebP ou PDF — 5 Mo maximum par fichier,{' '}
          {Math.min(ATTACHMENT_LIMITS.perUpload, remaining)} fichier(s) maximum
        </span>
        <input
          id={id}
          type="file"
          multiple
          accept={ATTACHMENT_LIMITS.accept}
          className="visually-hidden-file-input"
          disabled={disabled || remaining <= 0}
          onChange={(e) => {
            add(e.target.files);
            e.target.value = '';
          }}
        />
      </label>
      {error && (
        <p className="attachment-picker-error" role="alert">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <div className="attachments-preview-grid">
          {files.map((file, index) => (
            <PendingFile
              key={`${file.name}-${file.size}-${index}`}
              file={file}
              onRemove={() => {
                setError('');
                onChange(files.filter((_, i) => i !== index));
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
