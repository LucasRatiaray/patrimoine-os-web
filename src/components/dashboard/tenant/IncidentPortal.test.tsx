// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import IncidentPortal from './IncidentPortal';
import {
  createIncident,
  fetchIncidents,
  updateIncidentStatus,
  uploadIncidentAttachments,
} from '../../../services/incidentService';
import { fetchPortalOverview } from '../../../services/tenantPortalService';
import type { User } from '../../../types/api';
import type { Incident } from '../../../types/incident';

vi.mock('../../../services/incidentService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/incidentService')>();
  return {
    ...actual,
    fetchIncidents: vi.fn(),
    createIncident: vi.fn(),
    updateIncidentStatus: vi.fn(),
    uploadIncidentAttachments: vi.fn(),
    fetchAttachmentBlob: vi.fn(),
  };
});

vi.mock('../../../services/tenantPortalService', () => ({
  fetchPortalOverview: vi.fn(),
}));

const incident: Incident = {
  id: 'inc-1',
  tenantId: 'tenant-1',
  tenantName: 'Alice Martin',
  propertyId: 'prop-1',
  propertyName: 'Studio meublé',
  title: "Fuite d'eau sous l'évier",
  category: 'plomberie',
  urgency: 'haute',
  description: 'Fuite importante sous l évier de la cuisine.',
  status: 'nouveau',
  createdAt: '2026-06-10T08:00:00.000Z',
  attachments: [],
  timeline: [
    {
      id: 'evt-1',
      date: '2026-06-10T08:00:00.000Z',
      status: 'nouveau',
      comment: "Signalement initial de l'incident.",
      updatedBy: 'Alice Martin',
    },
  ],
};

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
    // jsdom ne fournit pas les URL blob utilisées pour les aperçus.
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    vi.mocked(fetchIncidents).mockResolvedValue([incident]);
    vi.mocked(fetchPortalOverview).mockResolvedValue({
      linked: true,
      profile: {
        firstName: 'Alice',
        lastName: 'Martin',
        email: 'alice.martin@email.com',
        phone: '',
      },
      leases: [
        {
          leaseId: 'lease-1',
          propertyId: 'prop-1',
          propertyName: 'Studio meublé',
          propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
          monthlyRent: 580,
          charges: 50,
          deposit: 580,
          leaseStart: '2025-09-15',
          leaseDuration: '1 an (meublé)',
          status: 'active',
          ownerName: 'Jean Proprio',
          ownerEmail: 'proprio@example.com',
        },
      ],
    });
    vi.mocked(createIncident).mockResolvedValue(incident);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders tenant sub-tabs and reporting form by default', async () => {
    render(<IncidentPortal user={mockTenantUser} />);

    expect(await screen.findByLabelText(/Objet du signalement/i)).toBeDefined();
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

    // Fill form fields (le formulaire apparaît une fois le bail en cours chargé)
    const titleInput = (await screen.findByLabelText(/Objet du signalement/i)) as HTMLInputElement;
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
    expect(createIncident).toHaveBeenCalledWith({
      leaseId: 'lease-1',
      title: 'Inondation salle de bain',
      category: 'plomberie',
      urgency: 'moyenne',
      description: 'Le robinet de la baignoire ne se ferme plus.',
    });
  });

  it('uploads the chosen photos with the new report', async () => {
    vi.mocked(uploadIncidentAttachments).mockResolvedValue(incident);
    render(<IncidentPortal user={mockTenantUser} />);

    const titleInput = await screen.findByLabelText(/Objet du signalement/i);
    fireEvent.change(titleInput, { target: { value: 'Inondation salle de bain' } });
    fireEvent.change(screen.getByLabelText(/Description détaillée/i), {
      target: { value: 'Le robinet de la baignoire ne se ferme plus.' },
    });

    const photo = new File(['png'], 'fuite.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText(/Ajouter des photos ou des PDF/i), {
      target: { files: [photo] },
    });
    expect(screen.getByText('fuite.png')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Envoyer le signalement/i }));

    await waitFor(() => {
      expect(uploadIncidentAttachments).toHaveBeenCalledWith('inc-1', [photo]);
    });
    expect(await screen.findByText(/prévenu par e-mail/i)).toBeDefined();
  });

  it('refuses files that are neither images nor PDF before sending', async () => {
    render(<IncidentPortal user={mockTenantUser} />);

    const picker = await screen.findByLabelText(/Ajouter des photos ou des PDF/i);
    fireEvent.change(picker, {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect((await screen.findByRole('alert')).textContent).toMatch(/notes\.txt/);
    expect(screen.queryByText('notes.txt')).toBeNull();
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

    // L'API renvoie l'incident mis à jour, rechargé ensuite dans la liste
    const resolved: Incident = {
      ...incident,
      status: 'résolu',
      timeline: [
        ...incident.timeline,
        {
          id: 'evt-2',
          date: '2026-06-11T08:00:00.000Z',
          status: 'résolu',
          comment: 'Intervention terminée avec succès.',
          updatedBy: 'Jean Dupont',
        },
      ],
    };
    vi.mocked(updateIncidentStatus).mockResolvedValue(resolved);
    vi.mocked(fetchIncidents).mockResolvedValue([resolved]);

    // Submit update
    const updateSubmitBtn = screen.getByRole('button', { name: /Enregistrer la mise à jour/i });
    fireEvent.click(updateSubmitBtn);

    // Verify comment is cleared and listed in timeline
    // L'incident résolu est clos : la console de mise à jour disparaît.
    await waitFor(() => {
      expect(screen.getByText('Intervention terminée avec succès.')).toBeDefined();
      expect(screen.getByText(/Incident clos/i)).toBeDefined();
    });
    expect(container.querySelector('#console-comment')).toBeNull();
    expect(updateIncidentStatus).toHaveBeenCalledWith(
      'inc-1',
      'résolu',
      'Intervention terminée avec succès.',
    );
  });

  it('shows readable statuses in the follow-up history', async () => {
    vi.mocked(fetchIncidents).mockResolvedValue([
      {
        ...incident,
        status: 'en_cours',
        timeline: [
          ...incident.timeline,
          {
            id: 'evt-2',
            date: '2026-06-11T08:00:00.000Z',
            status: 'en_cours',
            comment: 'Plombier prévu jeudi.',
            updatedBy: 'Jean Dupont',
          },
        ],
      },
    ]);
    const { container } = render(<IncidentPortal user={mockOwnerUser} />);
    fireEvent.click(await screen.findByText(/Fuite d'eau sous l'évier/i));

    const statuses = [...container.querySelectorAll('.step-status')].map((el) => el.textContent);
    expect(statuses).toEqual(['Statut : Nouveau', 'Statut : En cours']);
  });

  it('exposes the urgency levels as a named group of radio buttons', async () => {
    render(<IncidentPortal user={mockTenantUser} />);

    const group = await screen.findByRole('radiogroup', { name: "Niveau d'urgence" });
    const critical = within(group).getByRole('radio', { name: 'CRITIQUE' }) as HTMLInputElement;
    expect(within(group).getAllByRole('radio')).toHaveLength(4);

    fireEvent.click(critical);
    expect(critical.checked).toBe(true);
  });
});
