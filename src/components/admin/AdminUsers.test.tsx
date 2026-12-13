// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import AdminUsers from './AdminUsers';
import { fetchAdminUsers, setAdminUserStatus, unlockAdminUser } from '../../services/adminService';
import type { AdminUser } from '../../types/admin';

vi.mock('../../services/adminService', () => ({
  fetchAdminUsers: vi.fn(),
  setAdminUserStatus: vi.fn(),
  unlockAdminUser: vi.fn(),
}));

const account = (overrides: Partial<AdminUser>): AdminUser => ({
  id: 'u-owner',
  email: 'lea@example.test',
  firstName: 'Léa',
  lastName: 'Martin',
  role: 'owner',
  status: 'active',
  emailVerified: true,
  twoFactorEnabled: false,
  googleLinked: false,
  lockedUntil: null,
  lastLoginAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-11-01T10:00:00.000Z',
  ...overrides,
});

const me = account({
  id: 'me',
  email: 'admin@example.test',
  firstName: 'Alex',
  lastName: 'Admin',
  role: 'admin',
});
const lea = account({});
const karim = account({
  id: 'u-tenant',
  email: 'karim@example.test',
  firstName: 'Karim',
  lastName: 'Diallo',
  role: 'tenant',
  lockedUntil: '2099-01-01T00:00:00.000Z',
});

describe('AdminUsers', () => {
  beforeEach(() => {
    vi.mocked(fetchAdminUsers).mockResolvedValue({
      items: [me, lea, karim],
      total: 3,
      page: 1,
      pageSize: 20,
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('liste les comptes avec leur rôle et leur statut', async () => {
    render(<AdminUsers currentUserId="me" />);

    const table = await screen.findByRole('table', { name: 'Comptes de la plateforme' });
    const leaRow = within(table).getByRole('row', { name: /Léa Martin/ });
    expect(within(leaRow).getByText('Propriétaire')).toBeDefined();
    expect(within(leaRow).getByText('Actif')).toBeDefined();
    const karimRow = within(table).getByRole('row', { name: /Karim Diallo/ });
    expect(within(karimRow).getByText('Verrouillé')).toBeDefined();
  });

  it('ne propose aucune action sur son propre compte ni sur un administrateur', async () => {
    render(<AdminUsers currentUserId="me" />);

    const row = await screen.findByRole('row', { name: /Alex Admin/ });
    expect(within(row).queryByRole('button')).toBeNull();
    expect(within(row).getByText('Aucune action sur votre propre compte')).toBeDefined();
  });

  it('demande confirmation avant de suspendre un compte', async () => {
    vi.mocked(setAdminUserStatus).mockResolvedValue({ ...lea, status: 'suspended' });
    render(<AdminUsers currentUserId="me" />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Suspendre le compte de Léa Martin' }),
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('déconnecté de tous ses appareils');
    expect(setAdminUserStatus).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Suspendre' }));

    await waitFor(() => expect(setAdminUserStatus).toHaveBeenCalledWith('u-owner', 'suspended'));
    expect(
      await screen.findByRole('button', { name: 'Réactiver le compte de Léa Martin' }),
    ).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe('Le compte de Léa Martin est suspendu.');
  });

  it('déverrouille un compte verrouillé', async () => {
    vi.mocked(unlockAdminUser).mockResolvedValue({ ...karim, lockedUntil: null });
    render(<AdminUsers currentUserId="me" />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Déverrouiller le compte de Karim Diallo' }),
    );

    await waitFor(() => expect(unlockAdminUser).toHaveBeenCalledWith('u-tenant'));
    expect(
      await screen.findByText('Le compte de Karim Diallo est déverrouillé.', {
        selector: '.ui-alert',
      }),
    ).toBeDefined();
  });

  it('filtre par rôle et par statut', async () => {
    render(<AdminUsers currentUserId="me" initialStatus="locked" />);

    await waitFor(() =>
      expect(fetchAdminUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'locked', role: 'all', page: 1 }),
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Locataires' }));
    await waitFor(() =>
      expect(fetchAdminUsers).toHaveBeenLastCalledWith(expect.objectContaining({ role: 'tenant' })),
    );
    expect(screen.getByRole('button', { name: 'Locataires' }).getAttribute('aria-pressed')).toBe(
      'true',
    );

    fireEvent.change(screen.getByLabelText('Statut'), { target: { value: 'suspended' } });
    await waitFor(() =>
      expect(fetchAdminUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'suspended' }),
      ),
    );
  });

  it('affiche un état vide quand aucun compte ne correspond', async () => {
    vi.mocked(fetchAdminUsers).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    render(<AdminUsers currentUserId="me" />);

    expect(await screen.findByText('Aucun compte trouvé')).toBeDefined();
  });
});
