// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import LeaseForm from './LeaseForm';
import { createLease } from '../../services/leaseService';

// Mock the services
vi.mock('../../services/tenantService', () => ({
  fetchTenants: vi.fn().mockResolvedValue([
    {
      id: 'tenant-123',
      firstName: 'Jean',
      lastName: 'Dupont',
      email: 'jean.dupont@email.com',
      phone: '0612345678',
      status: 'inactive',
    },
    {
      id: 'tenant-456',
      firstName: 'Marie',
      lastName: 'Dubois',
      email: 'marie.dubois@email.com',
      phone: '0799887766',
      status: 'inactive',
    },
  ]),
}));

vi.mock('../../services/propertyService', () => ({
  fetchAllProperties: vi.fn().mockResolvedValue([
    {
      id: 'prop-123',
      name: 'Studio meublé',
      address: '12 rue de la Gare',
      status: 'libre',
      monthlyRent: 600,
      charges: 50,
      deposit: 600,
      dpe: 'C',
      description: 'Studio sympa',
    },
    {
      id: 'prop-occupied',
      name: 'Appartement F3',
      address: '45 avenue du Maine',
      status: 'occupé',
      monthlyRent: 1200,
      charges: 100,
      deposit: 1200,
      dpe: 'D',
      description: 'Bel appartement',
    },
  ]),
}));

vi.mock('../../services/leaseService', () => ({
  createLease: vi.fn().mockResolvedValue({ success: true }),
}));

describe('LeaseForm Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all basic fields once loaded', async () => {
    render(<LeaseForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />);

    // Wait for the loader to clear
    await waitFor(() => {
      expect(screen.queryByText(/Chargement des formulaires/i)).toBeNull();
    });

    expect(screen.getByLabelText(/Bien immobilier/i)).toBeDefined();
    expect(screen.getByLabelText(/Locataire/i)).toBeDefined();
    expect(screen.getByLabelText(/Type de bail/i)).toBeDefined();
    expect(screen.getByLabelText(/Loyer hors charges/i)).toBeDefined();
    expect(screen.getByLabelText(/Charges mensuelles/i)).toBeDefined();
    expect(screen.getByLabelText(/Dépôt de garantie/i)).toBeDefined();
    expect(screen.getByLabelText(/Date de début du bail/i)).toBeDefined();
    expect(screen.getByLabelText(/Date de fin du bail/i)).toBeDefined();
  });

  it('autofills financial inputs when a property is selected', async () => {
    render(<LeaseForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des formulaires/i)).toBeNull();
    });

    const propSelect = screen.getByLabelText(/Bien immobilier/i);
    fireEvent.change(propSelect, { target: { value: 'prop-123' } });

    // Financial values should be autofilled based on prop-123 (Rent: 600, Charges: 50, Deposit: 600)
    expect(screen.getByLabelText(/Loyer hors charges/i).getAttribute('value')).toBe('600');
    expect(screen.getByLabelText(/Charges mensuelles/i).getAttribute('value')).toBe('50');
    expect(screen.getByLabelText(/Dépôt de garantie/i).getAttribute('value')).toBe('600');
  });

  it('displays warnings and errors for invalid dates', async () => {
    render(<LeaseForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des formulaires/i)).toBeNull();
    });

    const startDateInput = screen.getByLabelText(/Date de début du bail/i);
    const endDateInput = screen.getByLabelText(/Date de fin du bail/i);

    fireEvent.change(startDateInput, { target: { value: '2026-06-01' } });
    fireEvent.change(endDateInput, { target: { value: '2026-05-31' } }); // End date before start date

    await waitFor(() => {
      expect(
        screen.getByText(/La date de fin doit être postérieure à la date de début/i),
      ).toBeDefined();
    });
  });

  it('displays business warnings when deposit exceeds legal limit (Loi Alur)', async () => {
    render(<LeaseForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des formulaires/i)).toBeNull();
    });

    // Select property and choose empty lease (vide)
    fireEvent.change(screen.getByLabelText(/Bien immobilier/i), { target: { value: 'prop-123' } });
    fireEvent.change(screen.getByLabelText(/Type de bail/i), { target: { value: 'vide' } });

    // Set rent to 600 and deposit to 1500 (> 1 month rent)
    fireEvent.change(screen.getByLabelText(/Loyer hors charges/i), { target: { value: '600' } });
    fireEvent.change(screen.getByLabelText(/Dépôt de garantie/i), { target: { value: '1500' } });

    await waitFor(() => {
      expect(
        screen.getByText(
          /Le dépôt de garantie légal maximum pour une location vide est de 1 mois de loyer/i,
        ),
      ).toBeDefined();
    });

    // Change to furnished (meuble) where limit is 2 months rent (deposit limit = 1200)
    fireEvent.change(screen.getByLabelText(/Type de bail/i), { target: { value: 'meuble' } });

    // Warning should update or still be there since 1500 > 1200
    await waitFor(() => {
      expect(
        screen.getByText(
          /Le dépôt de garantie légal maximum pour une location meublée est de 2 mois de loyer/i,
        ),
      ).toBeDefined();
    });
  });

  it('displays a warning when attempting to rent out an occupied property', async () => {
    render(<LeaseForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des formulaires/i)).toBeNull();
    });

    // Select occupied property
    fireEvent.change(screen.getByLabelText(/Bien immobilier/i), {
      target: { value: 'prop-occupied' },
    });

    await waitFor(() => {
      expect(screen.getByText(/Ce bien est actuellement occupé/i)).toBeDefined();
    });
  });

  it('calls createLease and onSave prop on submit with valid fields', async () => {
    const handleSave = vi.fn();
    const handleClose = vi.fn();
    render(<LeaseForm isOpen={true} onClose={handleClose} onSave={handleSave} />);

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des formulaires/i)).toBeNull();
    });

    // Fill fields
    fireEvent.change(screen.getByLabelText(/Bien immobilier/i), { target: { value: 'prop-123' } });
    fireEvent.change(screen.getByLabelText(/Locataire/i), { target: { value: 'tenant-123' } });
    fireEvent.change(screen.getByLabelText(/Type de bail/i), { target: { value: 'vide' } });
    fireEvent.change(screen.getByLabelText(/Loyer hors charges/i), { target: { value: '600' } });
    fireEvent.change(screen.getByLabelText(/Charges mensuelles/i), { target: { value: '50' } });
    fireEvent.change(screen.getByLabelText(/Dépôt de garantie/i), { target: { value: '600' } });
    fireEvent.change(screen.getByLabelText(/Date de début du bail/i), {
      target: { value: '2026-06-26' },
    });

    const submitBtn = screen.getByRole('button', { name: /Créer le bail/i });
    expect(submitBtn.hasAttribute('disabled')).toBe(false);

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(createLease).toHaveBeenCalledWith(
        expect.objectContaining({
          propertyId: 'prop-123',
          tenantId: 'tenant-123',
          monthlyRent: 600,
          charges: 50,
          deposit: 600,
          leaseStart: '2026-06-26',
          leaseDuration: '3 ans (vide)',
        }),
      );
      expect(handleSave).toHaveBeenCalled();
      expect(handleClose).toHaveBeenCalled();
    });
  });
});
