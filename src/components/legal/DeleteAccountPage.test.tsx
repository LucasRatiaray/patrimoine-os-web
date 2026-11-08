// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import DeleteAccountPage from './DeleteAccountPage';
import { apiClient } from '../../services/apiClient';
import { useAuthStore } from '../../store/authStore';

vi.mock('../../services/apiClient', () => ({
  apiClient: { post: vi.fn() },
}));

const open = (search: string) => {
  window.history.replaceState(null, '', `/delete-account${search}`);
  render(<DeleteAccountPage onNavigateToLogin={vi.fn()} />);
};

describe('DeleteAccountPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('deletes nothing until the user confirms, then logs out', async () => {
    useAuthStore.setState({ accessToken: 'access' });
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} });
    open('?token=tok-1');

    expect(apiClient.post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Confirmer la suppression définitive/i }));

    expect(await screen.findByText('Compte supprimé')).toBeDefined();
    expect(apiClient.post).toHaveBeenCalledWith('/auth/delete-account/confirm', {
      token: 'tok-1',
    });
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(window.location.search).toBe('');
  });

  it('explains an expired or reused link', async () => {
    vi.mocked(apiClient.post).mockRejectedValue({
      response: { data: { message: 'Ce lien de suppression a expiré.' } },
    });
    open('?token=old');

    fireEvent.click(screen.getByRole('button', { name: /Confirmer la suppression définitive/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/a expiré/);
  });

  it('refuses a link without token', () => {
    open('');

    expect(screen.getByRole('alert').textContent).toMatch(/Lien incomplet/);
    expect(screen.queryByRole('button', { name: /Confirmer/i })).toBeNull();
  });
});
