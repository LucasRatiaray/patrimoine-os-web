// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import PropertyDetail from './PropertyDetail';
import type { Property, PropertyFile, PropertyHistoryEvent } from '../../types/property';
import {
  createComparison,
  deleteComparison,
  deletePropertyFile,
  downloadFile,
  fetchFileBlob,
  fetchPropertyHistory,
  uploadPropertyFiles,
} from '../../services/propertyService';

vi.mock('../../services/propertyService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/propertyService')>()),
  deletePropertyFile: vi.fn(),
  downloadFile: vi.fn(),
  fetchFileBlob: vi.fn(),
  fetchProperty: vi.fn(),
  fetchPropertyHistory: vi.fn(),
  uploadPropertyFiles: vi.fn(),
  createComparison: vi.fn(),
  deleteComparison: vi.fn(),
}));

const diagnostic: PropertyFile = {
  id: 'file-doc-1',
  kind: 'document',
  name: 'Diagnostic_DPE.pdf',
  mimeType: 'application/pdf',
  size: 1258291,
  addedDate: '2026-01-16T10:00:00.000Z',
  url: '/properties/prop-1/files/file-doc-1',
};

const salon: PropertyFile = {
  id: 'file-photo-1',
  kind: 'photo',
  name: 'salon.jpg',
  mimeType: 'image/jpeg',
  size: 204800,
  addedDate: '2026-01-16T09:00:00.000Z',
  url: '/properties/prop-1/files/file-photo-1',
};

const mockProperty: Property = {
  id: 'prop-1',
  name: 'Appartement T3 centre-ville',
  address: '24 Rue de la République, 75011 Paris',
  status: 'occupé',
  monthlyRent: 1250,
  charges: 120,
  deposit: 1250,
  dpe: 'C (124 kWh/m².an)',
  addedDate: '2026-01-15T08:00:00.000Z',
  description: 'Très bel appartement de 3 pièces.',
  tenantName: 'Alice Martin',
  leaseStart: '2025-09-15',
  leaseDuration: '1 an (renouvelable)',
  photos: [
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
    'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=800',
  ],
  files: [diagnostic],
};

const repairEvent: PropertyHistoryEvent = {
  id: 'hist-1',
  date: '2026-01-20',
  type: 'repair',
  title: 'Remplacement de la serrure',
  description: 'Changement du barillet suite à clé cassée.',
};

describe('PropertyDetail Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchPropertyHistory).mockResolvedValue([repairEvent]);
    vi.mocked(fetchFileBlob).mockResolvedValue(new Blob(['x'], { type: 'application/pdf' }));
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders general infos tab by default on mount', () => {
    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    // Verify header and spec details
    expect(screen.getByText('Appartement T3 centre-ville')).toBeDefined();
    expect(screen.getByText(/24 Rue de la République/i)).toBeDefined();
    expect(screen.getAllByText(/1.*250.*€/).length).toBe(2);
    expect(screen.getByText(/120.*€.*mois/)).toBeDefined();
    expect(screen.getByText('C (124 kWh/m².an)')).toBeDefined();

    // Verify lease contract info is shown since status is 'occupé'
    expect(screen.getByText('Alice Martin')).toBeDefined();
    // Plus d'estimation inventée : seuls des chiffres calculés sont affichés.
    expect(screen.queryByText(/Advisor/)).toBeNull();
    expect(screen.getByText('Loyer annuel hors charges')).toBeDefined();
    expect(screen.getByText(/1 an \(renouvelable\)/i)).toBeDefined();

    // Verify edit/delete buttons are present
    expect(screen.getByRole('button', { name: 'Modifier' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeDefined();
  });

  it('navigates to photos tab and handles main photo selection', () => {
    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    // Click on "Photos" tab button
    const photosTabBtn = screen.getByRole('tab', { name: /Photos/i });
    fireEvent.click(photosTabBtn);

    // Verify main image rendering
    const mainImg = screen.getByAltText(/Vue principale/i) as HTMLImageElement;
    expect(mainImg.src).toContain('photo-1502672260266-1c1ef2d93688');

    // Click on the second thumbnail
    const thumbBtns = screen.getAllByRole('button', { name: /Afficher la photo/i });
    expect(thumbBtns.length).toBe(2);
    fireEvent.click(thumbBtns[1]);

    // Verify main image updated to the second photo url
    expect(mainImg.src).toContain('photo-1505691938895-1758d7feb511');
  });

  it('shows uploaded photos before external ones and uploads new photos', async () => {
    const onPropertyChange = vi.fn();
    const withPhoto = { ...mockProperty, files: [salon, diagnostic] };
    vi.mocked(uploadPropertyFiles).mockResolvedValue({ ...withPhoto, files: [salon, diagnostic] });
    render(
      <PropertyDetail
        property={withPhoto}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onPropertyChange={onPropertyChange}
      />,
    );
    fireEvent.click(screen.getByRole('tab', { name: /Photos/i }));

    // La photo déposée est chargée avec le jeton, puis affichée en premier.
    expect(screen.getAllByRole('button', { name: /Afficher la photo/i }).length).toBe(3);
    await waitFor(() =>
      expect((screen.getByAltText(/Vue principale/i) as HTMLImageElement).src).toBe('blob:preview'),
    );
    expect(fetchFileBlob).toHaveBeenCalledWith(salon.url);
    expect(screen.getByRole('button', { name: /Supprimer la photo salon.jpg/i })).toBeDefined();

    const input = screen.getByLabelText(/Choisir des photos/i);
    const photo = new File(['img'], 'chambre.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [photo] } });

    await waitFor(() => expect(onPropertyChange).toHaveBeenCalled());
    expect(uploadPropertyFiles).toHaveBeenCalledWith(
      'prop-1',
      'photo',
      [photo],
      expect.any(Function),
    );
  });

  it('refuses a PDF in the photo gallery without calling the API', () => {
    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('tab', { name: /Photos/i }));
    fireEvent.change(screen.getByLabelText(/Choisir des photos/i), {
      target: { files: [new File(['%PDF'], 'notice.pdf', { type: 'application/pdf' })] },
    });

    expect(screen.getByRole('alert').textContent).toMatch(/pas une image/i);
    expect(uploadPropertyFiles).not.toHaveBeenCalled();
  });

  it('lists vault documents and previews, downloads and deletes them through the API', async () => {
    const originalConfirm = window.confirm;
    window.confirm = vi.fn().mockReturnValue(true);
    vi.mocked(deletePropertyFile).mockResolvedValue(undefined);
    vi.mocked(downloadFile).mockResolvedValue(undefined);
    const onPropertyChange = vi.fn();

    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onPropertyChange={onPropertyChange}
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Coffre-fort' }));
    expect(screen.getByText(/Formats acceptés/i)).toBeDefined();
    expect(screen.queryByText(/pas encore enregistrés/i)).toBeNull();
    expect(screen.getByText('Diagnostic_DPE.pdf')).toBeDefined();
    expect(screen.getByText(/Taille : 1,2 Mo/i)).toBeDefined();

    fireEvent.click(
      screen.getByRole('button', { name: /Télécharger le document Diagnostic_DPE.pdf/i }),
    );
    expect(downloadFile).toHaveBeenCalledWith(diagnostic.url, 'Diagnostic_DPE.pdf');

    fireEvent.click(
      screen.getByRole('button', { name: /Prévisualiser le document Diagnostic_DPE.pdf/i }),
    );
    const frame = await screen.findByTitle('Diagnostic_DPE.pdf');
    expect(frame.getAttribute('src')).toBe('blob:preview');
    expect(fetchFileBlob).toHaveBeenCalledWith(diagnostic.url);
    fireEvent.click(screen.getByRole('button', { name: /Fermer l’aperçu/i }));
    expect(screen.queryByTitle('Diagnostic_DPE.pdf')).toBeNull();

    fireEvent.click(
      screen.getByRole('button', { name: /Supprimer le document Diagnostic_DPE.pdf/i }),
    );
    await waitFor(() => expect(onPropertyChange).toHaveBeenCalled());
    expect(deletePropertyFile).toHaveBeenCalledWith('prop-1', 'file-doc-1');
    expect(onPropertyChange.mock.calls[0][0].files).toEqual([]);

    window.confirm = originalConfirm;
  });

  it('navigates to history tab and renders timeline items', async () => {
    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    // Click on "Historique" tab button
    const historyTabBtn = screen.getByRole('tab', { name: /Historique/i });
    fireEvent.click(historyTabBtn);

    // Verify timeline item
    expect(await screen.findByText('Remplacement de la serrure')).toBeDefined();
    expect(fetchPropertyHistory).toHaveBeenCalledWith('prop-1');
    expect(screen.getByText('Changement du barillet suite à clé cassée.')).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Historique' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('says when the property has no history yet', async () => {
    vi.mocked(fetchPropertyHistory).mockResolvedValue([]);
    render(<PropertyDetail property={mockProperty} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(fetchPropertyHistory).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('tab', { name: 'Historique' }));

    expect(await screen.findByText('Aucun historique enregistré')).toBeDefined();
  });

  it('shows the error and lets the user retry when the history cannot be loaded', async () => {
    vi.mocked(fetchPropertyHistory).mockRejectedValueOnce(new Error('réseau'));
    render(<PropertyDetail property={mockProperty} onEdit={vi.fn()} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Historique' }));

    expect(await screen.findByRole('alert')).toBeDefined();
    expect(screen.queryByText('Aucun historique enregistré')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('Remplacement de la serrure')).toBeDefined();
  });

  it('navigates to comparisons tab, opens slider, toggles fullscreen, and triggers upload', async () => {
    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    // Navigate to "Photos" tab first
    const photosTabBtn = screen.getByRole('tab', { name: /Photos/i });
    fireEvent.click(photosTabBtn);

    // Verify sub-tabs are displayed (Photos Générales & Comparatif)
    const generalPill = screen.getByRole('button', { name: /Photos Générales/i });
    const compPill = screen.getByRole('button', { name: /Comparatif Travaux/i });
    expect(generalPill).toBeDefined();
    expect(compPill).toBeDefined();

    // Click on "Comparatif Travaux" pill
    fireEvent.click(compPill);

    // Verify mock comparison cards render empty state
    expect(screen.getByText('Aucun comparatif disponible')).toBeDefined();

    // Now render with a property having comparisons defined
    const mockPropertyWithComps = {
      ...mockProperty,
      comparisons: [
        {
          id: 'comp-1',
          title: 'Renovation Salon Test',
          category: 'Salon',
          beforeUrl: 'before.jpg',
          afterUrl: 'after.jpg',
          date: '2026-05-15',
        },
      ],
    };

    cleanup(); // clean up previous mount
    render(
      <PropertyDetail
        property={mockPropertyWithComps}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    // Click Photos -> Comparatif
    fireEvent.click(screen.getByRole('tab', { name: /Photos/i }));
    fireEvent.click(screen.getByRole('button', { name: /Comparatif Travaux/i }));

    // Verify comparison card is rendered
    expect(screen.getByText('Renovation Salon Test')).toBeDefined();
    expect(screen.getByText('Salon')).toBeDefined();

    // Click "Comparer" button
    const compareBtn = screen.getByRole('button', { name: 'Comparer' });
    fireEvent.click(compareBtn);

    // Verify overlay slider modal is open
    expect(screen.getByText('Renovation Salon Test (Salon)')).toBeDefined();
    const fullscreenToggle = screen.getByRole('button', { name: /Plein écran/i });
    expect(fullscreenToggle).toBeDefined();

    // Click toggle fullscreen
    fireEvent.click(fullscreenToggle);
    expect(screen.getByRole('button', { name: /Réduire/i })).toBeDefined();

    // Drag slider input range (simulate change)
    const rangeInput = screen.getByRole('slider', {
      name: /Ajuster le comparatif/i,
    }) as HTMLInputElement;
    expect(rangeInput.value).toBe('50');
    fireEvent.change(rangeInput, { target: { value: '80' } });
    expect(rangeInput.value).toBe('80');

    // Click close visualization
    const closeVisualBtn = screen.getByRole('button', { name: 'Fermer la visualisation' });
    fireEvent.click(closeVisualBtn);
    expect(screen.queryByText('Renovation Salon Test (Salon)')).toBeNull();
  });

  it('saves a comparison through the API and deletes it', async () => {
    const saved = {
      id: 'comp-9',
      title: 'Cuisine refaite',
      category: 'Cuisine',
      date: '2026-05-15',
      beforeUrl: '/properties/prop-1/comparisons/comp-9/before',
      afterUrl: '/properties/prop-1/comparisons/comp-9/after',
    };
    vi.mocked(createComparison).mockResolvedValue({ ...mockProperty, comparisons: [saved] });
    vi.mocked(deleteComparison).mockResolvedValue(undefined);
    const originalConfirm = window.confirm;
    window.confirm = vi.fn().mockReturnValue(true);
    const onPropertyChange = vi.fn();

    const { rerender } = render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onPropertyChange={onPropertyChange}
      />,
    );
    fireEvent.click(screen.getByRole('tab', { name: /Photos/i }));
    fireEvent.click(screen.getByRole('button', { name: /Comparatif Travaux/i }));
    fireEvent.click(screen.getByRole('button', { name: /Nouveau comparatif/i }));

    fireEvent.change(screen.getByLabelText(/Titre des travaux/i), {
      target: { value: 'Cuisine refaite' },
    });
    const before = new File(['b'], 'avant.jpg', { type: 'image/jpeg' });
    const after = new File(['a'], 'apres.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText('Photo avant travaux'), { target: { files: [before] } });
    fireEvent.change(screen.getByLabelText('Photo après travaux'), { target: { files: [after] } });
    fireEvent.click(screen.getByRole('button', { name: /Ajouter le comparatif/i }));

    await waitFor(() => expect(onPropertyChange).toHaveBeenCalled());
    expect(createComparison).toHaveBeenCalledWith(
      'prop-1',
      expect.objectContaining({ title: 'Cuisine refaite', before, after }),
    );

    // Le parent renvoie le bien à jour : les photos sont chargées avec le jeton.
    rerender(
      <PropertyDetail
        property={{ ...mockProperty, comparisons: [saved] }}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onPropertyChange={onPropertyChange}
      />,
    );
    expect(screen.getByText('Cuisine refaite')).toBeDefined();
    await waitFor(() => expect(fetchFileBlob).toHaveBeenCalledWith(saved.beforeUrl));
    expect(fetchFileBlob).toHaveBeenCalledWith(saved.afterUrl);

    fireEvent.click(
      screen.getByRole('button', { name: /Supprimer le comparatif Cuisine refaite/i }),
    );
    await waitFor(() => expect(deleteComparison).toHaveBeenCalledWith('prop-1', 'comp-9'));
    expect(onPropertyChange.mock.calls.at(-1)?.[0].comparisons).toEqual([]);
    window.confirm = originalConfirm;
  });

  it('moves between tabs with the arrow keys', () => {
    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    const infos = screen.getByRole('tab', { name: 'Infos' });
    expect(infos.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(infos, { key: 'ArrowRight' });
    const photos = screen.getByRole('tab', { name: 'Photos' });
    expect(photos.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(photos);
    fireEvent.keyDown(photos, { key: 'End' });
    expect(screen.getByRole('tab', { name: 'Historique' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Historique' }), { key: 'ArrowRight' });
    expect(infos.getAttribute('aria-selected')).toBe('true');
  });

  it('triggers onEdit and onDelete callbacks when buttons are clicked', () => {
    const handleEdit = vi.fn();
    const handleDelete = vi.fn();

    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />,
    );

    const editBtn = screen.getByRole('button', { name: 'Modifier' });
    fireEvent.click(editBtn);
    expect(handleEdit).toHaveBeenCalled();

    const deleteBtn = screen.getByRole('button', { name: 'Supprimer' });
    fireEvent.click(deleteBtn);
    expect(handleDelete).toHaveBeenCalled();
  });
});
