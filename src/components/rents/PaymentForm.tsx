import React, { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { updateRentStatus } from '../../services/rentService';
import { getApiErrorMessage } from '../../services/apiError';
import type { RentPayment } from '../../types/rent';
import './PaymentForm.css';

interface PaymentFormProps {
  isOpen: boolean;
  onClose: () => void;
  /** Reçoit l'échéance telle qu'enregistrée par l'API. */
  onSave: (paidPayment?: RentPayment) => void;
  payment: RentPayment | null;
}

export default function PaymentForm({ isOpen, onClose, onSave, payment }: PaymentFormProps) {
  // Form states
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Virement bancaire');
  const [comment, setComment] = useState('');

  // Errors state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen && payment) {
      setAmountPaid(String(payment.amount));
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setPaymentMethod('Virement bancaire');
      setComment('');
      setErrors({});
      setSubmitError('');
    }
  }, [isOpen, payment]);

  // Validations
  useEffect(() => {
    if (!isOpen) return;

    const validationErrors: Record<string, string> = {};

    if (!amountPaid) {
      validationErrors.amountPaid = 'Le montant payé est requis';
    } else if (Number(amountPaid) <= 0) {
      validationErrors.amountPaid = 'Le montant doit être supérieur à 0';
    }

    if (!paymentDate) {
      validationErrors.paymentDate = 'La date de paiement est requise';
    }

    setErrors(validationErrors);
  }, [amountPaid, paymentDate, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (Object.keys(errors).length > 0 || !payment) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const saved = await updateRentStatus(payment.id, 'payé', {
        amountPaid: Number(amountPaid),
        paymentMethod,
        paymentDate,
        comment: comment.trim() || undefined,
      });

      onSave(saved);
      onClose();
    } catch (err: unknown) {
      setSubmitError(getApiErrorMessage(err, "Une erreur est survenue lors de l'enregistrement."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const footer = (
    <>
      <Button variant="outline" onClick={onClose} type="button" disabled={isSubmitting}>
        Annuler
      </Button>
      <Button
        variant="primary"
        onClick={handleSubmit}
        type="submit"
        disabled={isSubmitting || Object.keys(errors).length > 0}
      >
        {isSubmitting ? 'Enregistrement...' : 'Enregistrer le paiement'}
      </Button>
    </>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Enregistrer un paiement" footer={footer}>
      {payment && (
        <form className="payment-form-container" onSubmit={handleSubmit}>
          {submitError && (
            <div className="payment-error-banner">
              <Icon name="alert" size={16} /> {submitError}
            </div>
          )}

          {/* Payment summary box */}
          <div className="payment-summary-box">
            <div className="payment-summary-row">
              <span className="summary-label">Locataire :</span>
              <span className="summary-value">{payment.tenantName}</span>
            </div>
            <div className="payment-summary-row">
              <span className="summary-label">Bien :</span>
              <span className="summary-value">{payment.propertyName}</span>
            </div>
            <div className="payment-summary-row">
              <span className="summary-label">Période :</span>
              <span className="summary-value">{payment.period}</span>
            </div>
            <div className="payment-summary-row payment-summary-row--highlight">
              <span className="summary-label">Montant dû :</span>
              <span className="summary-value">{payment.amount} €</span>
            </div>
          </div>

          {/* Amount input */}
          <div className="payment-form-field">
            <Input
              label="Montant reçu (€)"
              id="payment-amount-input"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Ex: 850"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              error={errors.amountPaid}
            />
          </div>

          {/* Date input */}
          <div className="payment-form-field">
            <Input
              label="Date de réception"
              id="payment-date-input"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              error={errors.paymentDate}
            />
          </div>

          {/* Payment Method Select */}
          <div className="payment-form-field">
            <label className="payment-form-label" htmlFor="payment-method-select">
              Mode de règlement
            </label>
            <select
              id="payment-method-select"
              className="payment-form-select"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="Virement bancaire">Virement bancaire</option>
              <option value="Prélèvement automatique">Prélèvement automatique</option>
              <option value="Chèque">Chèque</option>
              <option value="Espèces">Espèces</option>
              <option value="Autre">Autre</option>
            </select>
          </div>

          {/* Comments Textarea */}
          <div className="payment-form-field">
            <label className="payment-form-label" htmlFor="payment-comment-input">
              Commentaire / Notes (optionnel)
            </label>
            <textarea
              id="payment-comment-input"
              className="payment-form-textarea"
              placeholder="Ajoutez des détails (Ex: paiement partiel, retard justifié...)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </div>
        </form>
      )}
    </Modal>
  );
}
