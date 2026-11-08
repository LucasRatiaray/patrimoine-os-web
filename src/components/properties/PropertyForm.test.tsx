// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import PropertyForm from './PropertyForm';
import type { Property, PropertyFile } from '../../types/property';
import { deletePropertyFile, uploadPropertyFiles } from '../../services/propertyService';

vi.mock('../../services/propertyService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/propertyService')>()),
  deletePropertyFile: vi.fn(),
  fetchFileBlob: vi.fn(() => new Promise(() => undefined)),
  uploadPropertyFiles: vi.fn(),
}));

const fillValidForm = () => {
  fireEvent.change(screen.getByLabelText(/Nom du bien/i), { target: { value: 'Studio Gare' } });
  fireEvent.change(screen.getByLabelText(/Adresse postale/i), {
    target: { value: '3 place de la Gare, Lyon' },
  });
  fireEvent.change(screen.getByPlaceholderText(/Décrivez l'état général/i), {
    target: { value: 'Studio lumineux' },
  });
  fireEvent.change(screen.getByLabelText(/Loyer mensuel HC/i), { target: { value: '600' } });
  fireEvent.change(screen.getByLabelText(/Charges mensuelles/i), { target: { value: '40' } });
  fireEvent.change(screen.getByLabelText(/Dépôt de garantie/i), { target: { value: '600' } });
};

const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement;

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
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  it('sends the chosen files once the property is created', async () => {
    const created: Property = { ...mockProperty, id: 'prop-new', files: [] };
    const photo: PropertyFile = {
      id: 'f-1',
      kind: 'photo',
      name: 'salon.jpg',
      mimeType: 'image/jpeg',
      size: 3,
      addedDate: '2026-01-02T00:00:00.000Z',
      url: '/properties/prop-new/files/f-1',
    };
    const withPhoto = { ...created, files: [photo] };
    const withDoc = {
      ...created,
      files: [photo, { ...photo, id: 'f-2', kind: 'document' as const, name: 'bail.pdf' }],
    };
    vi.mocked(uploadPropertyFiles).mockResolvedValueOnce(withPhoto).mockResolvedValueOnce(withDoc);
    const onSave = vi.fn().mockResolvedValue(created);
    const onSaved = vi.fn();

    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={onSave}
        onSaved={onSaved}
        property={null}
      />,
    );
    fillValidForm();
    const image = new File(['img'], 'salon.jpg', { type: 'image/jpeg' });
    const pdf = new File(['%PDF'], 'bail.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput(), { target: { files: [image, pdf] } });

    expect(screen.getByText('salon.jpg')).toBeDefined();
    expect(screen.getByText(/Photo envoyée à l’enregistrement/i)).toBeDefined();
    expect(screen.getByText(/Document envoyé à l’enregistrement/i)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Créer le bien/i }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(withDoc));
    expect(onSave.mock.calls[0][0].id).toBe('');
    expect(uploadPropertyFiles).toHaveBeenCalledWith(
      'prop-new',
      'photo',
      [image],
      expect.any(Function),
    );
    expect(uploadPropertyFiles).toHaveBeenCalledWith(
      'prop-new',
      'document',
      [pdf],
      expect.any(Function),
    );
  });

  it('keeps the form open and reuses the created property when an upload fails', async () => {
    const created: Property = { ...mockProperty, id: 'prop-new', files: [] };
    vi.mocked(uploadPropertyFiles).mockRejectedValueOnce(new Error('Network Error'));
    const onSave = vi.fn().mockResolvedValue(created);
    const onSaved = vi.fn();

    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={onSave}
        onSaved={onSaved}
        property={null}
      />,
    );
    fillValidForm();
    fireEvent.change(fileInput(), {
      target: { files: [new File(['img'], 'salon.jpg', { type: 'image/jpeg' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: /Créer le bien/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/Le bien est enregistré/i);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByText('salon.jpg')).toBeDefined();

    // Nouvel essai : le bien créé est mis à jour, pas recréé.
    vi.mocked(uploadPropertyFiles).mockResolvedValueOnce(created);
    fireEvent.click(screen.getByRole('button', { name: /Créer le bien/i }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(onSave.mock.calls[1][0].id).toBe('prop-new');
  });

  it('refuses unsupported or oversized files before sending anything', () => {
    render(<PropertyForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} property={null} />);

    fireEvent.change(fileInput(), {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect(screen.getByRole('alert').textContent).toMatch(/ni une image .* ni un PDF/i);

    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'plan.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(fileInput(), { target: { files: [big] } });
    expect(screen.getByRole('alert').textContent).toMatch(/dépasse 5 Mo/i);
    expect(screen.queryByText('plan.pdf')).toBeNull();
  });

  it('deletes the saved files the owner removed when saving', async () => {
    const saved: PropertyFile = {
      id: 'f-9',
      kind: 'document',
      name: 'ancien-bail.pdf',
      mimeType: 'application/pdf',
      size: 2048,
      addedDate: '2026-01-02T00:00:00.000Z',
      url: '/properties/prop-123/files/f-9',
    };
    const property = { ...mockProperty, files: [saved] };
    vi.mocked(deletePropertyFile).mockResolvedValue(undefined);
    const onSave = vi.fn().mockResolvedValue({ ...property, files: [saved] });
    const onSaved = vi.fn();

    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={onSave}
        onSaved={onSaved}
        property={property}
      />,
    );
    expect(screen.getByText('ancien-bail.pdf')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Retirer le fichier ancien-bail.pdf/i }));
    expect(screen.queryByText('ancien-bail.pdf')).toBeNull();
    expect(deletePropertyFile).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Enregistrer les modifications/i }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(deletePropertyFile).toHaveBeenCalledWith('prop-123', 'f-9');
    expect(uploadPropertyFiles).not.toHaveBeenCalled();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all general inputs in creation mode by default', () => {
    render(<PropertyForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} property={null} />);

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
      <PropertyForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} property={mockProperty} />,
    );

    expect(screen.getByLabelText(/Nom du bien/i).getAttribute('value')).toBe('Villa Bellevue');
    expect(screen.getByLabelText(/Adresse postale/i).getAttribute('value')).toBe(
      '12 Rue des Oliviers, Nice',
    );
    expect(screen.getByPlaceholderText(/Décrivez l'état général/i).innerHTML).toBe(
      'Belle villa vue mer',
    );
    expect(screen.getByLabelText(/Loyer mensuel HC/i).getAttribute('value')).toBe('2500');
    expect(screen.getByLabelText(/Charges mensuelles/i).getAttribute('value')).toBe('200');
    expect(screen.getByLabelText(/Dépôt de garantie/i).getAttribute('value')).toBe('5000');
    expect(screen.getByRole('button', { name: /Enregistrer les modifications/i })).toBeDefined();
  });

  it('displays validation errors on submitting empty fields', async () => {
    render(<PropertyForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} property={null} />);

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
    render(<PropertyForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} property={null} />);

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

  it('only offers vacant and works statuses: occupied follows the lease', () => {
    render(<PropertyForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} property={null} />);

    expect(screen.getByLabelText('Libre')).toBeDefined();
    expect(screen.getByLabelText('En travaux')).toBeDefined();
    expect(screen.queryByLabelText(/Occupé/i)).toBeNull();
    expect(screen.queryByLabelText(/Nom du locataire/i)).toBeNull();
  });

  it('shows the status of a leased property as read-only', () => {
    render(
      <PropertyForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
        property={{ ...mockProperty, status: 'occupé', tenantName: 'Alice Martin' }}
      />,
    );

    expect(screen.getByText(/bail en cours \(Alice Martin\)/i)).toBeDefined();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('calls onSave prop with correctly validated values', async () => {
    const handleSave = vi.fn();
    render(<PropertyForm isOpen={true} onClose={vi.fn()} onSave={handleSave} property={null} />);

    // Fill valid values
    fireEvent.change(screen.getByLabelText(/Nom du bien/i), {
      target: { value: 'Appartement F4' },
    });
    fireEvent.change(screen.getByLabelText(/Adresse postale/i), {
      target: { value: '5 Avenue des Fleurs, Lyon' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Décrivez l'état général/i), {
      target: { value: 'Grand appartement lumineux' },
    });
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
        }),
      );
    });
  });
});
