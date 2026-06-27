// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import PaymentForm from './PaymentForm';
import { updateRentStatus } from '../../services/rentService';
import type { RentPayment } from '../../types/rent';

vi.mock('../../services/rentService', () => ({
  updateRentStatus: vi.fn().mockResolvedValue({ success: true }),
}));

const mockPayment: RentPayment = {
  id: 'rent-123',
  tenantId: 'tenant-123',
  tenantName: 'Jean Valjean',
  propertyId: 'prop-123',
  propertyName: 'Maison avec jardin',
  propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
  amount: 1530,
  dueDate: '2026-06-05',
  status: 'en retard',
  period: 'Juin 2026',
};

describe('PaymentForm Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all static fields and input fields with default values', () => {
    render(<PaymentForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} payment={mockPayment} />);

    // Verify prefilled summary details
    expect(screen.getByText('Jean Valjean')).toBeDefined();
    expect(screen.getByText('Maison avec jardin')).toBeDefined();
    expect(screen.getByText('Juin 2026')).toBeDefined();

    // Verify input fields
    expect(screen.getByLabelText(/Montant reçu/i)).toBeDefined();
    expect(screen.getByLabelText(/Date de réception/i)).toBeDefined();
    expect(screen.getByLabelText(/Mode de règlement/i)).toBeDefined();
    expect(screen.getByLabelText(/Commentaire/i)).toBeDefined();

    // Verify defaults
    expect(screen.getByLabelText(/Montant reçu/i).getAttribute('value')).toBe('1530');
    expect(screen.getByLabelText(/Date de réception/i).getAttribute('value')).toBe(
      new Date().toISOString().split('T')[0],
    );
  });

  it('shows error message if amount received is empty or invalid', async () => {
    render(<PaymentForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} payment={mockPayment} />);

    const amountInput = screen.getByLabelText(/Montant reçu/i);

    // Empty amount
    fireEvent.change(amountInput, { target: { value: '' } });
    await waitFor(() => {
      expect(screen.getByText(/Le montant payé est requis/i)).toBeDefined();
    });

    // Zero amount
    fireEvent.change(amountInput, { target: { value: '0' } });
    await waitFor(() => {
      expect(screen.getByText(/Le montant doit être supérieur à 0/i)).toBeDefined();
    });
  });

  it('calls updateRentStatus and triggers onSave callback on successful submit', async () => {
    const handleSave = vi.fn();
    const handleClose = vi.fn();
    render(
      <PaymentForm isOpen={true} onClose={handleClose} onSave={handleSave} payment={mockPayment} />,
    );

    // Modify values slightly
    fireEvent.change(screen.getByLabelText(/Montant reçu/i), { target: { value: '1530' } });
    fireEvent.change(screen.getByLabelText(/Commentaire/i), {
      target: { value: 'Payé en totalité' },
    });
    fireEvent.change(screen.getByLabelText(/Mode de règlement/i), {
      target: { value: 'Virement bancaire' },
    });

    const submitBtn = screen.getByRole('button', { name: /Enregistrer le paiement/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(updateRentStatus).toHaveBeenCalledWith(
        'rent-123',
        'payé',
        expect.objectContaining({
          amountPaid: 1530,
          paymentMethod: 'Virement bancaire',
          comment: 'Payé en totalité',
        }),
      );
      expect(handleSave).toHaveBeenCalled();
      expect(handleClose).toHaveBeenCalled();
    });
  });
});
