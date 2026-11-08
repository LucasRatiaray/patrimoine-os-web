// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import CandidatePortal from './CandidatePortal';
import {
  fetchApplications,
  fetchListings,
  submitApplication,
  updateApplicationStatus,
} from '../../../services/candidateService';
import { fetchFileBlob } from '../../../services/propertyService';
import type { User } from '../../../types/api';
import type { CandidateApplication, Listing } from '../../../types/candidate';

vi.mock('../../../services/candidateService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/candidateService')>();
  return {
    ...actual,
    fetchApplications: vi.fn(),
    fetchListings: vi.fn(),
    submitApplication: vi.fn(),
    updateApplicationStatus: vi.fn(),
    downloadApplicationDocument: vi.fn(),
  };
});

vi.mock('../../../services/propertyService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../services/propertyService')>()),
  fetchFileBlob: vi.fn(),
}));

const mockTenantUser: User = {
  id: 'user-3',
  email: 'marc.lefebvre@email.com',
  firstName: 'Marc',
  lastName: 'Lefebvre',
  role: 'TENANT',
  status: 'ACTIVE',
  isEmailVerified: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const mockOwnerUser: User = {
  ...mockTenantUser,
  id: 'user-2',
  email: 'owner@example.com',
  firstName: 'Jean',
  lastName: 'Dupont',
  role: 'OWNER',
};

const listing: Listing = {
  id: 'prop-1',
  name: 'Appartement T3 centre-ville',
  address: '24 Rue de la République, 69002 Lyon',
  monthlyRent: 1000,
  charges: 100,
  deposit: 1000,
  dpe: 'C',
  description: '',
  photos: [],
  uploadedPhotos: [],
  ownerFirstName: 'Jean',
};

const application: CandidateApplication = {
  id: 'cand-1',
  propertyId: 'prop-1',
  propertyName: 'Appartement T3 centre-ville',
  propertyAddress: listing.address,
  propertyRent: 1000,
  propertyCharges: 100,
  applicantName: 'Marc Lefebvre',
  applicantEmail: 'marc.lefebvre@email.com',
  occupation: 'Ingénieur Logiciel',
  monthlyIncome: 3500,
  status: 'pending',
  submittedAt: '2026-06-20T10:00:00Z',
  documentsPurged: false,
  documents: [
    {
      id: 'doc-1',
      category: 'identity',
      name: 'CNI_MarcLefebvre.pdf',
      mimeType: 'application/pdf',
      size: 1_400_000,
      uploadedAt: '2026-06-20T09:45:00Z',
      url: '/applications/cand-1/documents/doc-1',
    },
  ],
};

describe('CandidatePortal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchListings).mockResolvedValue([listing]);
    vi.mocked(fetchApplications).mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders candidate form and alerts error on empty submit', async () => {
    render(<CandidatePortal user={mockTenantUser} />);

    expect(await screen.findByText('Soumettre un dossier de location')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Envoyer ma candidature/i }));

    expect(await screen.findByText(/Veuillez sélectionner un bien immobilier/i)).toBeDefined();
    expect(submitApplication).not.toHaveBeenCalled();
  });

  it('previews the chosen listing with the photos uploaded by the owner', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:listing-photo');
    URL.revokeObjectURL = vi.fn();
    vi.mocked(fetchFileBlob).mockResolvedValue(new Blob(['img'], { type: 'image/jpeg' }));
    vi.mocked(fetchListings).mockResolvedValue([
      {
        ...listing,
        description: 'Lumineux, proche du métro',
        uploadedPhotos: [
          {
            id: 'ph-1',
            kind: 'photo',
            name: 'salon.jpg',
            mimeType: 'image/jpeg',
            size: 1000,
            addedDate: '2026-06-01T00:00:00Z',
            url: '/listings/prop-1/photos/ph-1',
          },
        ],
      },
    ]);
    render(<CandidatePortal user={mockTenantUser} />);

    fireEvent.change(await screen.findByLabelText(/Bien immobilier convoité/i), {
      target: { value: 'prop-1' },
    });

    expect(screen.getByText('Lumineux, proche du métro')).toBeDefined();
    const photo = (await screen.findByAltText(/photo 1/i)) as HTMLImageElement;
    expect(photo.src).toBe('blob:listing-photo');
    expect(fetchFileBlob).toHaveBeenCalledWith('/listings/prop-1/photos/ph-1');
  });

  it('submits the application with the required documents', async () => {
    vi.mocked(submitApplication).mockResolvedValue(application);
    render(<CandidatePortal user={mockTenantUser} />);

    fireEvent.change(await screen.findByLabelText(/Bien immobilier convoité/i), {
      target: { value: 'prop-1' },
    });
    fireEvent.change(screen.getByLabelText(/Situation \*/i), {
      target: { value: 'Chef de projet' },
    });
    fireEvent.change(screen.getByLabelText(/Revenus nets mensuels/i), {
      target: { value: '3200' },
    });

    const identity = new File(['id'], 'id_card.png', { type: 'image/png' });
    const residence = new File(['bill'], 'utility_bill.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText("Pièce d'identité"), { target: { files: [identity] } });
    fireEvent.change(screen.getByLabelText('Justificatif de domicile'), {
      target: { files: [residence] },
    });
    expect(await screen.findByText('id_card.png')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Envoyer ma candidature/i }));

    expect(await screen.findByText(/Votre dossier a été transmis/i)).toBeDefined();
    expect(submitApplication).toHaveBeenCalledWith(
      { propertyId: 'prop-1', occupation: 'Chef de projet', monthlyIncome: 3200 },
      { identity, residence },
    );
  });

  it('refuses a document that is neither an image nor a PDF', async () => {
    render(<CandidatePortal user={mockTenantUser} />);

    fireEvent.change(await screen.findByLabelText("Pièce d'identité"), {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect((await screen.findByRole('alert')).textContent).toMatch(/notes\.txt/);
    expect(screen.queryByText('notes.txt')).toBeNull();
  });

  it('lets the candidate withdraw a pending application', async () => {
    vi.mocked(fetchApplications).mockResolvedValue([application]);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<CandidatePortal user={mockTenantUser} />);

    fireEvent.click(await screen.findByRole('button', { name: /Retirer mon dossier/i }));

    await waitFor(() => {
      expect(updateApplicationStatus).toHaveBeenCalledWith('cand-1', 'withdrawn');
    });
  });

  it('renders landlord dashboard list and supports status approvals', async () => {
    vi.mocked(fetchApplications).mockResolvedValue([application]);
    render(<CandidatePortal user={mockOwnerUser} />);

    expect(await screen.findByText('Gestion des candidatures')).toBeDefined();
    expect(screen.getByText('>= 3x Loyer')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Marc Lefebvre/ }));
    expect(await screen.findByText('Détails de la candidature')).toBeDefined();
    expect(screen.getByText(/CNI_MarcLefebvre.pdf/i)).toBeDefined();

    vi.mocked(updateApplicationStatus).mockResolvedValue({ ...application, status: 'accepted' });
    vi.mocked(fetchApplications).mockResolvedValue([{ ...application, status: 'accepted' }]);
    fireEvent.click(screen.getByRole('button', { name: /Accepter le dossier/i }));

    expect(await screen.findByText(/Dossier traité : candidature acceptée/i)).toBeDefined();
    expect(updateApplicationStatus).toHaveBeenCalledWith('cand-1', 'accepted');
  });
});
