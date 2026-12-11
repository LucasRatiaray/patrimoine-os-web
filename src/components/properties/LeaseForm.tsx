import React, { useState, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { createLease } from '../../services/leaseService';
import { fetchTenants } from '../../services/tenantService';
import { fetchAllProperties } from '../../services/propertyService';
import { getApiErrorMessage } from '../../services/apiError';
import type { Property } from '../../types/property';
import type { Tenant } from '../../types/tenant';
import './LeaseForm.css';

interface LeaseFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  preselectedPropertyId?: string;
  preselectedTenantId?: string;
}

type LeaseType = 'vide' | 'meuble' | 'etudiant' | 'custom';

export default function LeaseForm({
  isOpen,
  onClose,
  onSave,
  preselectedPropertyId,
  preselectedTenantId,
}: LeaseFormProps) {
  // Lists
  const [properties, setProperties] = useState<Property[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [propertyId, setPropertyId] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [leaseType, setLeaseType] = useState<LeaseType>('vide');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [charges, setCharges] = useState('');
  const [deposit, setDeposit] = useState('');
  const [leaseStart, setLeaseStart] = useState('');
  const [leaseEnd, setLeaseEnd] = useState('');
  const [customDuration, setCustomDuration] = useState('');

  // Errors & Warnings
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Load lists
  useEffect(() => {
    if (!isOpen) return;

    const loadData = async () => {
      setLoading(true);
      try {
        const [propertiesData, tenantsData] = await Promise.all([
          fetchAllProperties(),
          fetchTenants(),
        ]);
        setProperties(propertiesData);
        setTenants(tenantsData);
      } catch (err) {
        setSubmitError(getApiErrorMessage(err, 'Impossible de charger les biens et locataires.'));
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isOpen]);

  // Set initial pre-selected values
  useEffect(() => {
    if (isOpen) {
      setPropertyId(preselectedPropertyId || '');
      setTenantId(preselectedTenantId || '');
      setLeaseType('vide');
      setMonthlyRent('');
      setCharges('');
      setDeposit('');
      setLeaseStart(new Date().toISOString().split('T')[0]);
      setLeaseEnd('');
      setCustomDuration('');
      setErrors({});
      setWarnings([]);
      setSubmitError('');
    }
  }, [isOpen, preselectedPropertyId, preselectedTenantId]);

  // Update default financial values when property changes
  useEffect(() => {
    if (!propertyId) return;
    const selectedProp = properties.find((p) => p.id === propertyId);
    if (selectedProp) {
      setMonthlyRent(String(selectedProp.monthlyRent));
      setCharges(String(selectedProp.charges));
      setDeposit(String(selectedProp.deposit));
    }
  }, [propertyId, properties]);

  // Validate form fields & business rules
  useEffect(() => {
    if (!isOpen) return;

    const validationErrors: Record<string, string> = {};
    const validationWarnings: string[] = [];

    // Basic Validations
    if (!propertyId) {
      validationErrors.propertyId = 'Le bien immobilier est requis';
    }
    if (!tenantId) {
      validationErrors.tenantId = 'Le locataire est requis';
    }
    if (!monthlyRent) {
      validationErrors.monthlyRent = 'Le loyer est requis';
    } else if (Number(monthlyRent) <= 0) {
      validationErrors.monthlyRent = 'Le loyer doit être supérieur à 0';
    }
    if (charges && Number(charges) < 0) {
      validationErrors.charges = 'Les charges ne peuvent pas être négatives';
    }
    if (deposit && Number(deposit) < 0) {
      validationErrors.deposit = 'Le dépôt de garantie ne peut pas être négatif';
    }
    if (!leaseStart) {
      validationErrors.leaseStart = 'La date de début du bail est requise';
    }

    if (leaseStart && leaseEnd) {
      const start = new Date(leaseStart);
      const end = new Date(leaseEnd);
      if (end <= start) {
        validationErrors.leaseEnd = 'La date de fin doit être postérieure à la date de début';
      }
    }

    if (leaseType === 'custom' && !customDuration.trim()) {
      validationErrors.customDuration = 'La durée personnalisée est requise';
    }

    // Business Rules Warnings (French legislation & Status verification)
    const selectedProp = properties.find((p) => p.id === propertyId);
    if (selectedProp && selectedProp.status !== 'libre') {
      const statusLabel = selectedProp.status === 'occupé' ? 'occupé' : 'en travaux';
      validationWarnings.push(
        `Attention : Ce bien est actuellement ${statusLabel}. Enregistrer ce bail écrasera le contrat précédent.`,
      );
    }

    const rentAmount = Number(monthlyRent) || 0;
    const depositAmount = Number(deposit) || 0;

    if (rentAmount > 0) {
      if (leaseType === 'vide' && depositAmount > rentAmount) {
        validationWarnings.push(
          'Loi Alur : Le dépôt de garantie légal maximum pour une location vide est de 1 mois de loyer hors charges.',
        );
      } else if (leaseType === 'meuble' && depositAmount > rentAmount * 2) {
        validationWarnings.push(
          'Loi Alur : Le dépôt de garantie légal maximum pour une location meublée est de 2 mois de loyer hors charges.',
        );
      }
    }

    setErrors(validationErrors);
    setWarnings(validationWarnings);
  }, [
    propertyId,
    tenantId,
    leaseType,
    monthlyRent,
    charges,
    deposit,
    leaseStart,
    leaseEnd,
    customDuration,
    properties,
    isOpen,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    let leaseDuration = '';
    switch (leaseType) {
      case 'vide':
        leaseDuration = '3 ans (vide)';
        break;
      case 'meuble':
        leaseDuration = '1 an (meublé)';
        break;
      case 'etudiant':
        leaseDuration = '9 mois (étudiant)';
        break;
      case 'custom':
        leaseDuration = customDuration;
        break;
    }

    try {
      await createLease({
        propertyId,
        tenantId,
        monthlyRent: Number(monthlyRent),
        charges: Number(charges) || 0,
        deposit: Number(deposit) || 0,
        leaseStart,
        leaseEnd: leaseEnd || undefined,
        leaseDuration,
      });

      onSave();
      onClose();
    } catch (err: unknown) {
      setSubmitError(
        getApiErrorMessage(err, 'Une erreur est survenue lors de la création du bail.'),
      );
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
        {isSubmitting ? 'Création...' : 'Créer le bail'}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Créer un nouveau contrat de bail"
      footer={footer}
    >
      {loading ? (
        <div className="lease-form-loading">
          <div className="lease-spinner" />
          <p>Chargement des formulaires...</p>
        </div>
      ) : (
        <form className="lease-form-container" onSubmit={handleSubmit}>
          {submitError && (
            <div className="lease-error-banner">
              <Icon name="alert" size={16} /> {submitError}
            </div>
          )}

          {/* Properties Selection */}
          <div className="lease-form-field">
            <label className="lease-form-label" htmlFor="lease-property-select">
              Bien immobilier
            </label>
            <select
              id="lease-property-select"
              className={`lease-form-select ${errors.propertyId ? 'lease-form-select--error' : ''}`}
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              disabled={!!preselectedPropertyId}
            >
              <option value="">-- Sélectionner un bien --</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.address}) - [
                  {p.status === 'libre' ? 'Libre' : p.status === 'occupé' ? 'Occupé' : 'Travaux'}]
                </option>
              ))}
            </select>
            {errors.propertyId && (
              <span className="lease-field-error">
                <Icon name="alert" size={16} /> {errors.propertyId}
              </span>
            )}
          </div>

          {/* Tenants Selection */}
          <div className="lease-form-field">
            <label className="lease-form-label" htmlFor="lease-tenant-select">
              Locataire
            </label>
            <select
              id="lease-tenant-select"
              className={`lease-form-select ${errors.tenantId ? 'lease-form-select--error' : ''}`}
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              disabled={!!preselectedTenantId}
            >
              <option value="">-- Sélectionner un locataire --</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.firstName} {t.lastName} ({t.email})
                </option>
              ))}
            </select>
            {errors.tenantId && (
              <span className="lease-field-error">
                <Icon name="alert" size={16} /> {errors.tenantId}
              </span>
            )}
          </div>

          {/* Lease Type Selection */}
          <div className="lease-form-field">
            <label className="lease-form-label" htmlFor="lease-type-select">
              Type de bail
            </label>
            <select
              id="lease-type-select"
              className="lease-form-select"
              value={leaseType}
              onChange={(e) => setLeaseType(e.target.value as LeaseType)}
            >
              <option value="vide">Location vide (3 ans - non meublé)</option>
              <option value="meuble">Location meublée (1 an)</option>
              <option value="etudiant">Location étudiant (9 mois)</option>
              <option value="custom">Autre / Durée personnalisée</option>
            </select>
          </div>

          {leaseType === 'custom' && (
            <div className="lease-form-field">
              <Input
                label="Durée personnalisée"
                id="lease-custom-duration-input"
                placeholder="Ex: 6 mois, 2 ans, etc."
                value={customDuration}
                onChange={(e) => setCustomDuration(e.target.value)}
                error={errors.customDuration}
              />
            </div>
          )}

          {/* Rent & Charges & Deposit */}
          <div className="lease-financials-grid">
            <Input
              label="Loyer hors charges (€)"
              id="lease-rent-input"
              type="number"
              min="0"
              placeholder="Ex: 850"
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
              error={errors.monthlyRent}
            />

            <Input
              label="Charges mensuelles (€)"
              id="lease-charges-input"
              type="number"
              min="0"
              placeholder="Ex: 50"
              value={charges}
              onChange={(e) => setCharges(e.target.value)}
              error={errors.charges}
            />

            <Input
              label="Dépôt de garantie (€)"
              id="lease-deposit-input"
              type="number"
              min="0"
              placeholder="Ex: 850"
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
              error={errors.deposit}
            />
          </div>

          {/* Lease Dates */}
          <div className="lease-dates-grid">
            <Input
              label="Date de début du bail"
              id="lease-start-date"
              type="date"
              value={leaseStart}
              onChange={(e) => setLeaseStart(e.target.value)}
              error={errors.leaseStart}
            />

            <Input
              label="Date de fin du bail (optionnelle)"
              id="lease-end-date"
              type="date"
              value={leaseEnd}
              onChange={(e) => setLeaseEnd(e.target.value)}
              error={errors.leaseEnd}
            />
          </div>

          {/* Warnings Banner */}
          {warnings.length > 0 && (
            <div className="lease-warnings-section">
              {warnings.map((w, index) => (
                <div key={index} className="lease-warning-item">
                  <span>
                    <Icon name="alert" size={16} />
                  </span>
                  <p>{w}</p>
                </div>
              ))}
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
