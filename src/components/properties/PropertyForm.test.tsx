// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import PropertyForm from './PropertyForm';
import type { Property } from '../../types/property';

const mockProperty: Property = {
  id: 'prop-123',
  name: 'Villa Bellevue',
  address: '12 Rue des Oliviers, Nice',
  description: 'Belle villa vue mer',
  status: 'libre',
  monthlyRent: 2500,
  charges: 200,
  deposit: 5000,
  dpe: 'B (75 kWh/m².an)',
  addedDate: '2026-01-01T00:00:00.000Z',
};

describe('PropertyForm Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all general inputs in creation mode by default', () => {
    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
        property={null}
      />
    );

    expect(screen.getByLabelText(/Nom du bien/i)).toBeDefined();
    expect(screen.getByLabelText(/Adresse postale/i)).toBeDefined();
    expect(screen.getByPlaceholderText(/Décrivez l'état général/i)).toBeDefined();
    expect(screen.getByLabelText(/Loyer mensuel HC/i)).toBeDefined();
    expect(screen.getByLabelText(/Charges mensuelles/i)).toBeDefined();
    expect(screen.getByLabelText(/Dépôt de garantie/i)).toBeDefined();
    expect(screen.getByText(/Classe Énergétique \(DPE\)/i)).toBeDefined();
    expect(screen.getByRole('button', { name: /Créer le bien/i })).toBeDefined();
  });

  it('pre-fills form inputs in edit mode', () => {
    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
        property={mockProperty}
      />
    );

    expect(screen.getByLabelText(/Nom du bien/i).getAttribute('value')).toBe('Villa Bellevue');
    expect(screen.getByLabelText(/Adresse postale/i).getAttribute('value')).toBe('12 Rue des Oliviers, Nice');
    expect(screen.getByPlaceholderText(/Décrivez l'état général/i).innerHTML).toBe('Belle villa vue mer');
    expect(screen.getByLabelText(/Loyer mensuel HC/i).getAttribute('value')).toBe('2500');
    expect(screen.getByLabelText(/Charges mensuelles/i).getAttribute('value')).toBe('200');
    expect(screen.getByLabelText(/Dépôt de garantie/i).getAttribute('value')).toBe('5000');
    expect(screen.getByRole('button', { name: /Enregistrer les modifications/i })).toBeDefined();
  });

  it('displays validation errors on submitting empty fields', async () => {
    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
        property={null}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Créer le bien/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Le nom du bien est requis/i)).toBeDefined();
      expect(screen.getByText(/L'adresse est requise/i)).toBeDefined();
      expect(screen.getByText(/La description est requise/i)).toBeDefined();
      expect(screen.getByText(/Le loyer est requis/i)).toBeDefined();
    });
  });

  it('displays validation errors for invalid numbers', async () => {
    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
        property={null}
      />
    );

    // Set invalid numbers
    const rentInput = screen.getByLabelText(/Loyer mensuel HC/i);
    const chargesInput = screen.getByLabelText(/Charges mensuelles/i);
    fireEvent.change(rentInput, { target: { value: '-500' } });
    fireEvent.change(chargesInput, { target: { value: '-10' } });

    const submitBtn = screen.getByRole('button', { name: /Créer le bien/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Le loyer doit être un nombre strictement positif/i)).toBeDefined();
      expect(screen.getByText(/Les charges doivent être supérieures ou égales à 0/i)).toBeDefined();
    });
  });

  it('shows conditional lease details when status is changed to "occupé"', async () => {
    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
        property={null}
      />
    );

    // Initially, lease inputs are not visible
    expect(screen.queryByLabelText(/Nom du locataire/i)).toBeNull();

    // Select "Occupé" status radio
    const occupeRadio = screen.getByLabelText(/Occupé/i);
    fireEvent.click(occupeRadio);

    // Now, lease inputs must be visible
    expect(screen.getByLabelText(/Nom du locataire/i)).toBeDefined();
    expect(screen.getByLabelText(/Début du bail/i)).toBeDefined();
    expect(screen.getByLabelText(/Durée du bail/i)).toBeDefined();

    // Triggers lease validations on submit
    const submitBtn = screen.getByRole('button', { name: /Créer le bien/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Le nom du locataire est requis/i)).toBeDefined();
      expect(screen.getByText(/La date de début de bail est requise/i)).toBeDefined();
    });
  });

  it('calls onSave prop with correctly validated values', async () => {
    const handleSave = vi.fn();
    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={handleSave}
        property={null}
      />
    );

    // Fill valid values
    fireEvent.change(screen.getByLabelText(/Nom du bien/i), { target: { value: 'Appartement F4' } });
    fireEvent.change(screen.getByLabelText(/Adresse postale/i), { target: { value: '5 Avenue des Fleurs, Lyon' } });
    fireEvent.change(screen.getByPlaceholderText(/Décrivez l'état général/i), { target: { value: 'Grand appartement lumineux' } });
    fireEvent.change(screen.getByLabelText(/Loyer mensuel HC/i), { target: { value: '950' } });
    fireEvent.change(screen.getByLabelText(/Charges mensuelles/i), { target: { value: '75' } });
    fireEvent.change(screen.getByLabelText(/Dépôt de garantie/i), { target: { value: '950' } });

    const submitBtn = screen.getByRole('button', { name: /Créer le bien/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleSave).toHaveBeenCalled();
      expect(handleSave).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Appartement F4',
          address: '5 Avenue des Fleurs, Lyon',
          description: 'Grand appartement lumineux',
          monthlyRent: 950,
          charges: 75,
          deposit: 950,
          status: 'libre',
        })
      );
    });
  });
});
