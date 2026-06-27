import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { fetchReminders, createReminder, updateReminderStatus } from '../../services/rentService';
import { generateMiseEnDemeurePDF } from '../../services/pdfGenerator';
import type { RentPayment, RentReminder } from '../../types/rent';
import './RemindersModal.css';

interface RemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: RentPayment | null;
}

export default function RemindersModal({ isOpen, onClose, payment }: RemindersModalProps) {
  const [reminders, setReminders] = useState<RentReminder[]>([]);
  const [loading, setLoading] = useState(true);

  // New reminder form state
  const [type, setType] = useState<'simple' | 'mise_en_demeure'>('simple');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<'envoyé' | 'reçu' | 'payé'>('envoyé');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load reminders
  const loadReminders = async () => {
    if (!payment) return;
    setLoading(true);
    try {
      const data = await fetchReminders(payment.id);
      // Sort reminders by date desc
      setReminders(data.sort((a, b) => b.date.localeCompare(a.date)));
    } catch (err) {
      console.error('Erreur lors du chargement des relances', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && payment) {
      loadReminders();
      setDate(new Date().toISOString().split('T')[0]);
      setType('simple');
      setStatus('envoyé');
      setError('');
    }
  }, [isOpen, payment]);

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;

    if (!date) {
      setError('La date de relance est requise');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await createReminder({
        rentId: payment.id,
        type,
        date,
        status,
      });

      // Reload
      await loadReminders();

      // Reset form but keep date as today
      setType('simple');
      setStatus('envoyé');
    } catch (err: any) {
      setError(err.message || 'Impossible de créer la relance');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateReminderStatus = async (id: string, newStatus: 'envoyé' | 'reçu' | 'payé') => {
    try {
      await updateReminderStatus(id, newStatus);
      // Local state update for immediate feedback
      setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r)));
    } catch {
      alert('Impossible de mettre à jour le statut de la relance.');
    }
  };

  const handleDownloadDemand = (reminder: RentReminder) => {
    if (!payment) return;
    generateMiseEnDemeurePDF(payment, reminder.date);
  };

  const getTypeLabel = (t: 'simple' | 'mise_en_demeure') => {
    return t === 'simple' ? 'Relance simple' : 'Mise en demeure';
  };

  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Historique des relances - ${payment?.tenantName}`}
      footer={
        <Button variant="outline" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      <div className="reminders-modal-content">
        {payment && (
          <div className="reminders-payment-info">
            <strong>Bien :</strong> {payment.propertyName} | <strong>Période :</strong>{' '}
            {payment.period} | <strong>Montant dû :</strong> {payment.amount} €
          </div>
        )}

        {/* Section 1: Form to Add Reminder */}
        <form onSubmit={handleAddReminder} className="reminder-add-form">
          <h3 className="reminder-section-title">Nouvelle relance</h3>
          {error && <div className="reminder-error-banner">⚠️ {error}</div>}

          <div className="reminder-form-grid">
            <div className="reminder-form-field">
              <label htmlFor="reminder-type-select" className="reminder-field-label">
                Type
              </label>
              <select
                id="reminder-type-select"
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="reminder-select"
              >
                <option value="simple">Relance simple</option>
                <option value="mise_en_demeure">Mise en demeure</option>
              </select>
            </div>

            <div className="reminder-form-field">
              <Input
                label="Date d'envoi"
                id="reminder-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="reminder-form-field">
              <label htmlFor="reminder-status-select" className="reminder-field-label">
                Statut
              </label>
              <select
                id="reminder-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="reminder-select"
              >
                <option value="envoyé">Envoyé</option>
                <option value="reçu">Reçu</option>
                <option value="payé">Payé</option>
              </select>
            </div>
          </div>

          <div className="reminder-submit-container">
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement...' : 'Enregistrer la relance'}
            </Button>
          </div>
        </form>

        {/* Section 2: Reminder Logs History */}
        <div className="reminders-history-section">
          <h3 className="reminder-section-title">Reminders Logs</h3>

          {loading ? (
            <div className="reminders-loading">Chargement de l'historique...</div>
          ) : reminders.length === 0 ? (
            <div className="reminders-empty">Aucune relance envoyée pour le moment.</div>
          ) : (
            <div className="reminders-timeline">
              {reminders.map((r) => (
                <div className="reminder-timeline-item" key={r.id}>
                  <div className="reminder-timeline-dot"></div>
                  <div className="reminder-timeline-content">
                    <div className="reminder-timeline-header">
                      <span className="reminder-date">{formatDate(r.date)}</span>
                      <span className={`reminder-type-badge reminder-type-badge--${r.type}`}>
                        {getTypeLabel(r.type)}
                      </span>
                    </div>

                    <div className="reminder-timeline-actions">
                      <div className="reminder-status-updater">
                        <label htmlFor={`status-select-${r.id}`} className="visually-hidden">
                          Mettre à jour le statut
                        </label>
                        <select
                          id={`status-select-${r.id}`}
                          value={r.status}
                          onChange={(e) => handleUpdateReminderStatus(r.id, e.target.value as any)}
                          className={`reminder-status-select reminder-status-select--${r.status}`}
                        >
                          <option value="envoyé">Envoyé</option>
                          <option value="reçu">Reçu</option>
                          <option value="payé">Payé</option>
                        </select>
                      </div>

                      {r.type === 'mise_en_demeure' && (
                        <button
                          type="button"
                          className="reminder-btn-pdf"
                          onClick={() => handleDownloadDemand(r)}
                          title="Télécharger la mise en demeure PDF"
                        >
                          📥 Lettre PDF
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
