// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import CandidatePortal from './CandidatePortal';
import { resetMockApplications } from '../../../services/candidateService';
import type { User } from '../../../types/api';

const mockTenantUser: User = {
  id: 'tenant-3',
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

describe('CandidatePortal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetMockApplications();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders candidate form and alerts error on empty submit', async () => {
    render(<CandidatePortal user={mockTenantUser} />);

    // Renders section title
    expect(await screen.findByText('Soumettre un dossier de location')).toBeDefined();

    // Find submit button
    const submitBtn = screen.getByRole('button', { name: /Envoyer ma candidature/i });
    expect(submitBtn).toBeDefined();

    // Trigger submit on empty form
    fireEvent.click(submitBtn);

    // Should display validation error
    expect(await screen.findByText(/Veuillez sélectionner un bien immobilier/i)).toBeDefined();
  });

  it('allows candidate to fill form, upload required files and submit', async () => {
    const { container } = render(<CandidatePortal user={mockTenantUser} />);

    // Wait for available properties select to render
    await screen.findByText('Soumettre un dossier de location');
    const select = container.querySelector('#property-select') as HTMLSelectElement;
    expect(select).toBeDefined();

    // Select first property option
    fireEvent.change(select, { target: { value: 'prop-1' } });

    // Fill occupation and income
    const occupationInput = screen.getByPlaceholderText(/Ex: CDI Ingénieur/i) as HTMLInputElement;
    const incomeInput = screen.getByPlaceholderText(/Ex: 2500/i) as HTMLInputElement;
    
    fireEvent.change(occupationInput, { target: { value: 'Chef de projet' } });
    fireEvent.change(incomeInput, { target: { value: '3200' } });

    // Simulate file uploads (Identity & Residence)
    // We target file inputs by selecting all hidden inputs
    const fileInputs = container.querySelectorAll('.file-hidden-input');
    expect(fileInputs.length).toBe(4);

    const fakeIdentityFile = new File(['hello'], 'id_card.png', { type: 'image/png' });
    const fakeResidenceFile = new File(['world'], 'utility_bill.pdf', { type: 'application/pdf' });

    // Dispatch files change
    fireEvent.change(fileInputs[0], { target: { files: [fakeIdentityFile] } });
    fireEvent.change(fileInputs[1], { target: { files: [fakeResidenceFile] } });

    // Wait for files display in UI
    expect(await screen.findByText('id_card.png')).toBeDefined();
    expect(await screen.findByText('utility_bill.pdf')).toBeDefined();

    // Submit form
    const submitBtn = screen.getByRole('button', { name: /Envoyer ma candidature/i });
    fireEvent.click(submitBtn);

    // Verify success banner is shown
    expect(await screen.findByText(/Votre dossier a été soumis avec succès/i)).toBeDefined();
  });

  it('renders landlord dashboard list and supports status approvals', async () => {
    const { container } = render(<CandidatePortal user={mockOwnerUser} />);

    // Wait for landlord list view
    expect(await screen.findByText('Gestion des candidatures')).toBeDefined();

    // Verify default mock item (Marc Lefebvre) is present
    expect(screen.getByText('Marc Lefebvre')).toBeDefined();

    // Click on Marc Lefebvre to show detail drawer
    const card = screen.getByText('Marc Lefebvre').closest('.candidate-app-card');
    expect(card).toBeDefined();
    fireEvent.click(card!);

    // Detail drawer shows documents and actions
    expect(await screen.findByText('Détails de la candidature')).toBeDefined();
    expect(screen.getByText(/CNI_MarcLefebvre.pdf/i)).toBeDefined();

    // Click on "Accepter le dossier"
    const acceptBtn = screen.getByRole('button', { name: /Accepter le dossier/i });
    expect(acceptBtn).toBeDefined();
    fireEvent.click(acceptBtn);

    // Verification that status label updates
    expect(await screen.findByText(/Dossier traité : candidature acceptée/i)).toBeDefined();
  });
});
