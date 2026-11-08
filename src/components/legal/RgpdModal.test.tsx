// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import RgpdModal from './RgpdModal';
import { apiClient } from '../../services/apiClient';
import type { User } from '../../types/api';

vi.mock('../../services/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

// Mock URL object methods for jsdom
global.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

const mockUser: User = {
  id: 'usr-12345678-abcd',
  email: 'jean.dupont@example.com',
  firstName: 'Jean',
  lastName: 'Dupont',
  role: 'OWNER',
  status: 'ACTIVE',
  isEmailVerified: true,
  twoFactorEnabled: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('RgpdModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Ouverture : le profil indique si le compte a un mot de passe.
    vi.mocked(apiClient.get).mockResolvedValue({ data: { hasPassword: true } });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders modal content when open', () => {
    render(<RgpdModal isOpen={true} onClose={() => {}} user={mockUser} />);

    expect(screen.getByText(/Vos Données Personnelles & Droits RGPD/i)).toBeDefined();
    expect(screen.getByText(/Droit à la portabilité \(Article 20 du RGPD\)/i)).toBeDefined();
    expect(screen.getByText(/Droit à l’effacement \/ Droit à l’oubli/i)).toBeDefined();
  });

  it('triggers data export on button click', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        exportDate: '2026-10-24T12:00:00Z',
        user: mockUser,
      },
    });

    render(<RgpdModal isOpen={true} onClose={() => {}} user={mockUser} />);

    const exportBtn = screen.getByRole('button', {
      name: /Télécharger mes données/i,
    });
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(screen.getByText(/Fichier téléchargé avec succès !/i)).toBeDefined();
    });
  });

  it('reports a failed export instead of downloading a partial local copy', async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error('Network Error'));

    render(<RgpdModal isOpen={true} onClose={() => {}} user={mockUser} />);
    fireEvent.click(screen.getByRole('button', { name: /Télécharger mes données/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/injoignable/i);
    expect(screen.queryByText(/Fichier téléchargé avec succès/i)).toBeNull();
    expect(global.URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('confirms deletion of a Google account (no password) with an e-mailed link', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { hasPassword: false } });
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} });
    render(<RgpdModal isOpen={true} onClose={() => {}} user={mockUser} />);

    fireEvent.click(screen.getByRole('button', { name: /Demander la suppression définitive/i }));

    expect(await screen.findByText(/créé avec Google et n’a pas de mot de passe/i)).toBeDefined();
    expect(screen.queryByLabelText(/Confirmez avec votre mot de passe/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Recevoir le lien de confirmation/i }));

    expect(await screen.findByText(/lien de confirmation, valable 30 minutes/i)).toBeDefined();
    expect(apiClient.post).toHaveBeenCalledWith('/auth/me/delete-account/request-email');
  });

  it('displays confirmation form and submits account deletion', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { message: 'Compte supprimé' },
    });

    const onClose = vi.fn();
    render(<RgpdModal isOpen={true} onClose={onClose} user={mockUser} />);

    // Click to request deletion
    const requestDeleteBtn = screen.getByRole('button', {
      name: /Demander la suppression définitive/i,
    });
    fireEvent.click(requestDeleteBtn);

    // Password input appears
    const passwordInput = screen.getByLabelText(/Confirmez avec votre mot de passe/i);
    expect(passwordInput).toBeDefined();

    fireEvent.change(passwordInput, { target: { value: 'Secret!123' } });

    const confirmBtn = screen.getByRole('button', {
      name: /Confirmer la suppression irrévocable/i,
    });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/auth/me/delete-account', {
        password: 'Secret!123',
      });
    });
  });

  it('displays error banner if deletion fails', async () => {
    vi.mocked(apiClient.post).mockRejectedValue({
      response: { data: { message: 'Mot de passe incorrect.' } },
    });

    render(<RgpdModal isOpen={true} onClose={() => {}} user={mockUser} />);

    const requestDeleteBtn = screen.getByRole('button', {
      name: /Demander la suppression définitive/i,
    });
    fireEvent.click(requestDeleteBtn);

    const passwordInput = screen.getByLabelText(/Confirmez avec votre mot de passe/i);
    fireEvent.change(passwordInput, { target: { value: 'BadPassword' } });

    const confirmBtn = screen.getByRole('button', {
      name: /Confirmer la suppression irrévocable/i,
    });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(screen.getByText(/Mot de passe incorrect\./i)).toBeDefined();
    });
  });
});
