import { useState, useEffect, useCallback } from 'react';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { fetchReminders, createReminder, updateReminderStatus } from '../../services/rentService';
import { generateMiseEnDemeurePDF } from '../../services/pdfGenerator';
import { useAuthStore } from '../../store/authStore';
import { getApiErrorMessage } from '../../services/apiError';
import type { ReminderStatus, ReminderType, RentPayment, RentReminder } from '../../types/rent';
import './RemindersModal.css';

interface RemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: RentPayment | null;
}

export default function RemindersModal({ isOpen, onClose, payment }: RemindersModalProps) {
  const user = useAuthStore((state) => state.user);
  const [reminders, setReminders] = useState<RentReminder[]>([]);
  const [loading, setLoading] = useState(true);

  // Type de la prochaine relance : la date et le statut sont fixés par l'API.
  const [type, setType] = useState<ReminderType>('simple');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadReminders = useCallback(async () => {
    if (!payment) return;
    setLoading(true);
    try {
      const data = await fetchReminders(payment.id);
      setReminders([...data].sort((a, b) => b.date.localeCompare(a.date)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger les relances.'));
    } finally {
      setLoading(false);
    }
  }, [payment]);

  useEffect(() => {
    if (isOpen && payment) {
      setType('simple');
      setError('');
      setNotice('');
      void loadReminders();
    }
  }, [isOpen, payment, loadReminders]);

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;

    setIsSubmitting(true);
    setError('');
    setNotice('');

    try {
      const created = await createReminder(payment.id, type);
      setNotice(
        created.emailDelivered === false
          ? "Relance enregistrée, mais l'e-mail n'a pas pu être envoyé au locataire."
          : 'Relance envoyée par e-mail au locataire.',
      );
      await loadReminders();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Impossible d'envoyer la relance."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateReminderStatus = async (id: string, newStatus: ReminderStatus) => {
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
    generateMiseEnDemeurePDF(payment, reminder.date, {
      name: user ? `${user.firstName} ${user.lastName}` : '',
      email: user?.email ?? '',
    });
  };

  const getTypeLabel = (t: ReminderType) => {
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
          {error && (
            <div className="reminder-error-banner" role="alert">
              <Icon name="alert" size={16} /> {error}
            </div>
          )}

          {notice && (
            <div className="reminder-notice-banner" role="status">
              {notice}
            </div>
          )}
          <div className="reminder-form-grid">
            <div className="reminder-form-field">
              <label htmlFor="reminder-type-select" className="reminder-field-label">
                Type
              </label>
              <select
                id="reminder-type-select"
                value={type}
                onChange={(e) => setType(e.target.value as ReminderType)}
                className="reminder-select"
              >
                <option value="simple">Relance simple</option>
                <option value="mise_en_demeure">Mise en demeure</option>
              </select>
            </div>
            <p className="reminder-help-text">
              La relance est envoyée par e-mail au locataire et datée d&apos;aujourd&apos;hui.
            </p>
          </div>

          <div className="reminder-submit-container">
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Envoi...' : 'Envoyer la relance'}
            </Button>
          </div>
        </form>

        {/* Section 2: Reminder Logs History */}
        <div className="reminders-history-section">
          <h3 className="reminder-section-title">Historique</h3>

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
                          onChange={(e) =>
                            handleUpdateReminderStatus(r.id, e.target.value as ReminderStatus)
                          }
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
                          <Icon name="download" size={16} /> Lettre PDF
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
