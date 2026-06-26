// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ComparisonUploadForm from './ComparisonUploadForm';

describe('ComparisonUploadForm Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ComparisonUploadForm
        isOpen={false}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders form inputs and handles custom category toggle', () => {
    render(
      <ComparisonUploadForm
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    );

    // Verify dialog headers and fields
    expect(screen.getByText('Ajouter un Comparatif Avant / Après')).toBeDefined();
    expect(screen.getByLabelText(/Titre des travaux/i)).toBeDefined();
    expect(screen.getByLabelText(/Catégorie/i)).toBeDefined();
    expect(screen.getByLabelText(/Date de réalisation/i)).toBeDefined();

    // Verify drop zones are present
    expect(screen.getAllByText(/Glissez-déposez/i).length).toBe(2);

    // Verify submit button starts disabled
    const submitBtn = screen.getByRole('button', { name: /Ajouter le comparatif/i }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    // Toggle category to 'Autre' and check custom category input appears
    const categorySelect = screen.getByLabelText(/Catégorie/i) as HTMLSelectElement;
    fireEvent.change(categorySelect, { target: { value: 'Autre' } });

    expect(screen.getByLabelText(/Nom de la catégorie personnalisée/i)).toBeDefined();
  });
});
