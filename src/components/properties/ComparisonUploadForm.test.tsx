// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import ComparisonUploadForm from './ComparisonUploadForm';

describe('ComparisonUploadForm Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  const before = new File(['b'], 'avant.jpg', { type: 'image/jpeg' });
  const after = new File(['a'], 'apres.png', { type: 'image/png' });

  const fill = () => {
    fireEvent.change(screen.getByLabelText(/Titre des travaux/i), {
      target: { value: '  Rénovation cuisine ' },
    });
    fireEvent.change(screen.getByLabelText('Photo avant travaux'), {
      target: { files: [before] },
    });
    fireEvent.change(screen.getByLabelText('Photo après travaux'), {
      target: { files: [after] },
    });
  };

  it('sends the title, category and both photo files', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ComparisonUploadForm isOpen={true} onClose={vi.fn()} onSave={onSave} />);
    fill();
    fireEvent.change(screen.getByLabelText(/Date de réalisation/i), {
      target: { value: '2026-05-15' },
    });

    const submit = screen.getByRole('button', { name: /Ajouter le comparatif/i });
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(submit);

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        title: 'Rénovation cuisine',
        category: 'Cuisine',
        date: '2026-05-15',
        before,
        after,
      }),
    );
    // Formulaire vidé après l'envoi.
    await waitFor(() =>
      expect((screen.getByLabelText(/Titre des travaux/i) as HTMLInputElement).value).toBe(''),
    );
  });

  it('keeps the entry and shows the error when the API refuses it', async () => {
    const onSave = vi.fn().mockRejectedValue({
      response: { data: { message: 'Limite de 20 comparatifs par bien atteinte.' } },
    });
    render(<ComparisonUploadForm isOpen={true} onClose={vi.fn()} onSave={onSave} />);
    fill();
    fireEvent.click(screen.getByRole('button', { name: /Ajouter le comparatif/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/Limite de 20 comparatifs/);
    expect((screen.getByLabelText(/Titre des travaux/i) as HTMLInputElement).value).toBe(
      '  Rénovation cuisine ',
    );
  });

  it('refuses a PDF or an oversized image as a photo', () => {
    render(<ComparisonUploadForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Photo avant travaux'), {
      target: { files: [new File(['%PDF'], 'devis.pdf', { type: 'application/pdf' })] },
    });
    expect(screen.getByRole('alert').textContent).toMatch(/pas une image/i);

    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(screen.getByLabelText('Photo après travaux'), { target: { files: [big] } });
    expect(screen.getByRole('alert').textContent).toMatch(/dépasse 5 Mo/i);
    expect(
      (screen.getByRole('button', { name: /Ajouter le comparatif/i }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ComparisonUploadForm isOpen={false} onClose={vi.fn()} onSave={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders form inputs and handles custom category toggle', () => {
    render(<ComparisonUploadForm isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />);

    // Verify dialog headers and fields
    expect(screen.getByText('Ajouter un Comparatif Avant / Après')).toBeDefined();
    expect(screen.getByLabelText(/Titre des travaux/i)).toBeDefined();
    expect(screen.getByLabelText(/Catégorie/i)).toBeDefined();
    expect(screen.getByLabelText(/Date de réalisation/i)).toBeDefined();

    // Verify drop zones are present
    expect(screen.getAllByText(/Glissez-déposez/i).length).toBe(2);

    // Verify submit button starts disabled
    const submitBtn = screen.getByRole('button', {
      name: /Ajouter le comparatif/i,
    }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    // Toggle category to 'Autre' and check custom category input appears
    const categorySelect = screen.getByLabelText(/Catégorie/i) as HTMLSelectElement;
    fireEvent.change(categorySelect, { target: { value: 'Autre' } });

    expect(screen.getByLabelText(/Nom de la catégorie personnalisée/i)).toBeDefined();
  });
});
