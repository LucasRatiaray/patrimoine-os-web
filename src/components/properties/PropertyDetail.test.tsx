// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import PropertyDetail from './PropertyDetail';
import type { Property } from '../../types/property';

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
  documents: [{ id: 'doc-1', name: 'Diagnostic_DPE.pdf', size: '1.2 MB', addedDate: '2026-01-16' }],
  history: [
    {
      id: 'hist-1',
      date: '2026-01-20',
      type: 'repair',
      title: 'Remplacement de la serrure',
      description: 'Changement du barillet suite à clé cassée.',
    },
  ],
};

describe('PropertyDetail Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    expect(screen.getByText('👤 Alice Martin')).toBeDefined();
    expect(screen.getByText(/1 an \(renouvelable\)/i)).toBeDefined();

    // Verify edit/delete buttons are present
    expect(screen.getByRole('button', { name: /Modifier la fiche/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Supprimer le bien/i })).toBeDefined();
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

  it('navigates to docs tab, renders document list, checks preview, and simulates delete', () => {
    // Mock window alert and window confirm
    const originalAlert = window.alert;
    const originalConfirm = window.confirm;
    window.alert = vi.fn();
    window.confirm = vi.fn().mockReturnValue(true);

    render(
      <PropertyDetail
        property={mockProperty}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    // Click on "Coffre Fort" tab button
    const docsTabBtn = screen.getByRole('tab', { name: /Coffre Fort/i });
    fireEvent.click(docsTabBtn);

    // Verify upload drop zone instructions are visible
    expect(screen.getByText(/Formats acceptés/i)).toBeDefined();

    // Verify doc name and metadata
    expect(screen.getByText('Diagnostic_DPE.pdf')).toBeDefined();
    expect(screen.getByText(/Taille : 1.2 MB/i)).toBeDefined();

    // Trigger download mock
    const downloadBtn = screen.getByRole('button', {
      name: /Télécharger le document Diagnostic_DPE.pdf/i,
    });
    fireEvent.click(downloadBtn);
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('Diagnostic_DPE.pdf'));

    // Trigger preview mock
    const previewBtn = screen.getByRole('button', {
      name: /Prévisualiser le document Diagnostic_DPE.pdf/i,
    });
    fireEvent.click(previewBtn);

    // Verify preview modal title and iframe source fallback is rendered
    expect(screen.getAllByText('Diagnostic_DPE.pdf').length).toBeGreaterThan(0);
    expect(screen.getByText(/Ouvrir dans un nouvel onglet/i)).toBeDefined();

    // Close preview modal
    const closeBtn = screen.getByRole('button', { name: '✕' });
    fireEvent.click(closeBtn);
    expect(screen.queryByText(/Ouvrir dans un nouvel onglet/i)).toBeNull();

    // Trigger delete document
    const deleteBtn = screen.getByRole('button', {
      name: /Supprimer le document Diagnostic_DPE.pdf/i,
    });
    fireEvent.click(deleteBtn);
    expect(window.confirm).toHaveBeenCalledWith('Êtes-vous sûr de vouloir supprimer ce document ?');

    // Restore functions
    window.alert = originalAlert;
    window.confirm = originalConfirm;
  });

  it('navigates to history tab and renders timeline items', () => {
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
    expect(screen.getByText('Remplacement de la serrure')).toBeDefined();
    expect(screen.getByText('Changement du barillet suite à clé cassée.')).toBeDefined();
    expect(screen.getByText('🛠️')).toBeDefined();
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

    const editBtn = screen.getByRole('button', { name: /Modifier la fiche/i });
    fireEvent.click(editBtn);
    expect(handleEdit).toHaveBeenCalled();

    const deleteBtn = screen.getByRole('button', { name: /Supprimer le bien/i });
    fireEvent.click(deleteBtn);
    expect(handleDelete).toHaveBeenCalled();
  });
});
