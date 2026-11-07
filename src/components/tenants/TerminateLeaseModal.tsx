import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { terminateLease } from '../../services/leaseService';
import { getApiErrorMessage } from '../../services/apiError';
import type { TenantLease } from '../../types/tenant';

interface TerminateLeaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTerminated: () => void;
  tenantName: string;
  lease: TenantLease | null;
}

const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
};

export default function TerminateLeaseModal({
  isOpen,
  onClose,
  onTerminated,
  tenantName,
  lease,
}: TerminateLeaseModalProps) {
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEndDate(todayIso());
      setError('');
    }
  }, [isOpen]);

  const handleConfirm = async () => {
    if (!lease?.leaseId) return;
    if (!endDate) {
      setError('La date de fin est requise.');
      return;
    }
    if (endDate < lease.leaseStart) {
      setError('La date de fin ne peut pas précéder le début du bail.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await terminateLease(lease.leaseId, endDate);
      onTerminated();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de résilier le bail.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Résilier le bail"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose} disabled={isSubmitting}>
            Annuler
          </Button>
          <Button
            variant="danger"
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Résiliation…' : 'Confirmer la résiliation'}
          </Button>
        </>
      }
    >
      {lease && (
        <div className="tenant-form">
          <p>
            Bail de <strong>{tenantName}</strong> pour <strong>{lease.propertyName}</strong>. Le
            bien redeviendra libre et les échéances non payées après cette date seront supprimées.
          </p>
          {error && (
            <div className="tenant-form-error" role="alert">
              {error}
            </div>
          )}
          <Input
            id="lease-end-date"
            label="Date de fin effective"
            type="date"
            value={endDate}
            min={lease.leaseStart}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      )}
    </Modal>
  );
}
