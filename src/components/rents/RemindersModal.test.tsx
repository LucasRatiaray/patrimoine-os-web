// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import RemindersModal from './RemindersModal';
import { fetchReminders, createReminder, updateReminderStatus } from '../../services/rentService';
import { generateMiseEnDemeurePDF } from '../../services/pdfGenerator';
import type { RentPayment, RentReminder } from '../../types/rent';

vi.mock('../../services/rentService', () => ({
  fetchReminders: vi.fn(),
  createReminder: vi.fn(),
  updateReminderStatus: vi.fn(),
}));

vi.mock('../../services/pdfGenerator', () => ({
  generateMiseEnDemeurePDF: vi.fn(),
}));

const mockPayment: RentPayment = {
  id: 'rent-123',
  tenantId: 'tenant-123',
  tenantName: 'Alice Martin',
  propertyId: 'prop-123',
  propertyName: 'Studio meublé',
  propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
  amount: 630,
  dueDate: '2026-06-05',
  status: 'en retard',
  period: 'Juin 2026',
};

const mockReminders: RentReminder[] = [
  {
    id: 'rem-1',
    rentId: 'rent-123',
    type: 'simple',
    date: '2026-06-10',
    status: 'reçu',
  },
  {
    id: 'rem-2',
    rentId: 'rent-123',
    type: 'mise_en_demeure',
    date: '2026-06-15',
    status: 'envoyé',
  },
];

describe('RemindersModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchReminders).mockResolvedValue([...mockReminders]);
    vi.mocked(createReminder).mockResolvedValue({
      id: 'rem-new',
      rentId: 'rent-123',
      type: 'simple',
      date: '2026-06-20',
      status: 'envoyé',
    });
    vi.mocked(updateReminderStatus).mockResolvedValue({
      id: 'rem-1',
      rentId: 'rent-123',
      type: 'simple',
      date: '2026-06-10',
      status: 'payé',
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('fetches and renders the list of reminders', async () => {
    render(<RemindersModal isOpen={true} onClose={vi.fn()} payment={mockPayment} />);

    expect(screen.getByText('Historique des relances - Alice Martin')).toBeDefined();

    await waitFor(() => {
      // Timeline rendering
      expect(screen.getByText('10/06/2026')).toBeDefined();
      expect(screen.getByText('15/06/2026')).toBeDefined();
      expect(screen.getAllByText('Relance simple').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Mise en demeure').length).toBeGreaterThan(0);
    });
  });

  it('can submit a new reminder', async () => {
    render(<RemindersModal isOpen={true} onClose={vi.fn()} payment={mockPayment} />);

    await waitFor(() => {
      expect(screen.getByText('10/06/2026')).toBeDefined();
    });

    const typeSelect = screen.getByLabelText('Type');
    fireEvent.change(typeSelect, { target: { value: 'mise_en_demeure' } });

    const submitBtn = screen.getByRole('button', { name: /Envoyer la relance/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      // La date et le statut sont fixés par l'API, qui envoie aussi l'e-mail.
      expect(createReminder).toHaveBeenCalledWith('rent-123', 'mise_en_demeure');
      // Should reload list
      expect(fetchReminders).toHaveBeenCalledTimes(2);
    });
  });

  it('can update reminder status using the inline select', async () => {
    render(<RemindersModal isOpen={true} onClose={vi.fn()} payment={mockPayment} />);

    await waitFor(() => {
      expect(screen.getByText('10/06/2026')).toBeDefined();
    });

    const statusSelects = screen.getAllByRole('combobox');
    // 1er combobox : type de la nouvelle relance ; puis un statut par relance,
    // triées par date décroissante (rem-2 puis rem-1).
    fireEvent.change(statusSelects[2], { target: { value: 'payé' } });

    await waitFor(() => {
      expect(updateReminderStatus).toHaveBeenCalledWith('rem-1', 'payé');
    });
  });

  it('triggers PDF download when clicking Download button on a Mise en Demeure row', async () => {
    render(<RemindersModal isOpen={true} onClose={vi.fn()} payment={mockPayment} />);

    await waitFor(() => {
      expect(screen.getByText('Mise en demeure')).toBeDefined();
    });

    const downloadBtn = screen.getByRole('button', { name: /Lettre PDF/i });
    fireEvent.click(downloadBtn);

    expect(generateMiseEnDemeurePDF).toHaveBeenCalledWith(
      mockPayment,
      '2026-06-15',
      expect.objectContaining({ name: expect.any(String), email: expect.any(String) }),
    );
  });
});
