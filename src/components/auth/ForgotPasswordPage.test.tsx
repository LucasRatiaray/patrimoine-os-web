// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ForgotPasswordPage from './ForgotPasswordPage';
import { apiClient } from '../../services/apiClient';

vi.mock('../../services/apiClient', () => ({
  apiClient: { post: vi.fn() },
}));

const submit = (email: string) => {
  render(<ForgotPasswordPage onNavigateToLogin={vi.fn()} />);
  fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value: email } });
  fireEvent.click(screen.getByRole('button', { name: /envoyer|réinitialis/i }));
};

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('confirms the request once the API accepted it', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} });
    submit('lea@example.com');

    expect(await screen.findByText(/Si un compte existe pour/i)).toBeDefined();
    expect(apiClient.post).toHaveBeenCalledWith('/auth/forgot-password', {
      email: 'lea@example.com',
    });
  });

  it('reports a failure instead of pretending an e-mail was sent', async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new Error('Network Error'));
    submit('lea@example.com');

    expect((await screen.findByRole('alert')).textContent).toMatch(/injoignable/i);
    expect(screen.queryByText(/Si un compte existe pour/i)).toBeNull();
  });
});
