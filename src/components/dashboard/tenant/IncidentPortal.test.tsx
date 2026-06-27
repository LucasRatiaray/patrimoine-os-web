// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import IncidentPortal from './IncidentPortal';
import type { User } from '../../../types/api';

const mockTenantUser: User = {
  id: 'user-1',
  email: 'alice.martin@email.com',
  firstName: 'Alice',
  lastName: 'Martin',
  role: 'TENANT',
  status: 'ACTIVE',
  isEmailVerified: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const mockOwnerUser: User = {
  id: 'user-2',
  email: 'owner@example.com',
  firstName: 'Jean',
  lastName: 'Dupont',
  role: 'OWNER',
  status: 'ACTIVE',
  isEmailVerified: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('IncidentPortal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders tenant sub-tabs and reporting form by default', () => {
    render(<IncidentPortal user={mockTenantUser} />);

    expect(screen.getByText('Gestion des Incidents & Interventions')).toBeDefined();
    expect(screen.getByText(/Signaler un dysfonctionnement/i)).toBeDefined();
    expect(screen.getByText(/Suivi de mes demandes/i)).toBeDefined();

    // Verify form elements exist
    expect(screen.getByLabelText(/Domaine /i)).toBeDefined();
    expect(screen.getByLabelText(/Objet du signalement/i)).toBeDefined();
    expect(screen.getByLabelText(/Description détaillée/i)).toBeDefined();
  });

  it('allows tenant to submit a new incident and displays a success banner', async () => {
    render(<IncidentPortal user={mockTenantUser} />);

    // Fill form fields
    const titleInput = screen.getByLabelText(/Objet du signalement/i) as HTMLInputElement;
    const descTextarea = screen.getByLabelText(/Description détaillée/i) as HTMLTextAreaElement;

    fireEvent.change(titleInput, { target: { value: 'Inondation salle de bain' } });
    fireEvent.change(descTextarea, {
      target: { value: 'Le robinet de la baignoire ne se ferme plus.' },
    });

    // Submit form
    const submitBtn = screen.getByRole('button', { name: /Envoyer le signalement/i });
    fireEvent.click(submitBtn);

    // Verify success banner displays
    await waitFor(() => {
      expect(screen.getByText(/Votre incident a bien été enregistré/i)).toBeDefined();
    });
  });

  it('renders owner list overview and allows updating incident status and timeline', async () => {
    const { container } = render(<IncidentPortal user={mockOwnerUser} />);

    // Verify search filters exist for owner
    const searchInput = container.querySelector('.owner-search-input');
    expect(searchInput).toBeDefined();

    // Verify the list has mock incidents (e.g., Alice Martin's fuite d'eau)
    const incidentCard = await screen.findByText(/Fuite d'eau sous l'évier/i);
    expect(incidentCard).toBeDefined();

    // Click on the incident card to display details panel
    fireEvent.click(incidentCard);

    // Verify details title and description are shown
    expect(screen.getByText('Description du problème')).toBeDefined();
    expect(screen.getByText(/Mettre à jour l'intervention/i)).toBeDefined();

    // Fill follow up update
    const statusSelect = container.querySelector('#new-status-select') as HTMLSelectElement;
    const commentTextarea = container.querySelector('#console-comment') as HTMLTextAreaElement;

    fireEvent.change(statusSelect, { target: { value: 'résolu' } });
    fireEvent.change(commentTextarea, { target: { value: 'Intervention terminée avec succès.' } });

    // Submit update
    const updateSubmitBtn = screen.getByRole('button', { name: /Enregistrer la mise à jour/i });
    fireEvent.click(updateSubmitBtn);

    // Verify comment is cleared and listed in timeline
    await waitFor(() => {
      expect(commentTextarea.value).toBe('');
      expect(screen.getByText('Intervention terminée avec succès.')).toBeDefined();
    });
  });
});
