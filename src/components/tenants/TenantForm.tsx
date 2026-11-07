import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { createTenant, updateTenant } from '../../services/tenantService';
import { getApiErrorMessage } from '../../services/apiError';
import type { Tenant, TenantInput } from '../../types/tenant';

interface TenantFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (tenant: Tenant) => void;
  /** Fiche à modifier ; absente pour une création. */
  tenant?: Tenant | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s().-]*$/;

export default function TenantForm({ isOpen, onClose, onSaved, tenant }: TenantFormProps) {
  const [form, setForm] = useState<TenantInput>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof TenantInput, string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      firstName: tenant?.firstName ?? '',
      lastName: tenant?.lastName ?? '',
      email: tenant?.email ?? '',
      phone: tenant?.phone ?? '',
    });
    setErrors({});
    setSubmitError('');
  }, [isOpen, tenant]);

  const update = (field: keyof TenantInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const validate = (): boolean => {
    const next: Partial<Record<keyof TenantInput, string>> = {};
    if (!form.firstName.trim()) next.firstName = 'Le prénom est requis.';
    if (!form.lastName.trim()) next.lastName = 'Le nom est requis.';
    if (!EMAIL_PATTERN.test(form.email.trim())) next.email = 'Adresse e-mail invalide.';
    if (form.phone && !PHONE_PATTERN.test(form.phone)) {
      next.phone = 'Le téléphone ne peut contenir que des chiffres, espaces, +, -, ( et ).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError('');
    const input: TenantInput = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone?.trim() || undefined,
    };

    try {
      const saved = tenant ? await updateTenant(tenant.id, input) : await createTenant(input);
      onSaved(saved);
      onClose();
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, "Impossible d'enregistrer le locataire."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={tenant ? 'Modifier le locataire' : 'Ajouter un locataire'}
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose} disabled={isSubmitting}>
            Annuler
          </Button>
          <Button
            variant="primary"
            type="submit"
            onClick={() => void handleSubmit()}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </>
      }
    >
      <form className="tenant-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <div className="tenant-form-error" role="alert">
            {submitError}
          </div>
        )}
        <div className="tenant-form-grid">
          <Input
            id="tenant-first-name"
            label="Prénom"
            value={form.firstName}
            onChange={update('firstName')}
            error={errors.firstName}
            autoComplete="off"
            required
          />
          <Input
            id="tenant-last-name"
            label="Nom"
            value={form.lastName}
            onChange={update('lastName')}
            error={errors.lastName}
            autoComplete="off"
            required
          />
          <Input
            id="tenant-email"
            label="E-mail"
            type="email"
            value={form.email}
            onChange={update('email')}
            error={errors.email}
            autoComplete="off"
            required
          />
          <Input
            id="tenant-phone"
            label="Téléphone (facultatif)"
            type="tel"
            value={form.phone}
            onChange={update('phone')}
            error={errors.phone}
            autoComplete="off"
          />
        </div>
      </form>
    </Modal>
  );
}
