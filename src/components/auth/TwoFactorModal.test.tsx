// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import TwoFactorModal from './TwoFactorModal';
import { apiClient } from '../../services/apiClient';
import type { User } from '../../types/api';

const mockUserDisabled: User = {
  id: 'usr_1',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'OWNER',
  status: 'ACTIVE',
  isEmailVerified: true,
  twoFactorEnabled: false,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

const mockUserEnabled: User = {
  ...mockUserDisabled,
  twoFactorEnabled: true,
};

const onClose = vi.fn();
const onStatusChange = vi.fn();

describe('TwoFactorModal Component', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    onClose.mockClear();
    onStatusChange.mockClear();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <TwoFactorModal
        isOpen={false}
        onClose={onClose}
        user={mockUserDisabled}
        onStatusChange={onStatusChange}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('loads setup QR code and secret when 2FA is not enabled', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        secret: 'TESTSECRET123',
        otpauthUrl: 'otpauth://totp/test',
        qrCodeDataUrl: 'data:image/png;base64,testdata',
      },
    });

    render(
      <TwoFactorModal
        isOpen={true}
        onClose={onClose}
        user={mockUserDisabled}
        onStatusChange={onStatusChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('TESTSECRET123')).toBeDefined();
      expect(screen.getByAltText('QR Code TOTP')).toBeDefined();
    });
  });

  it('submits code to enable 2FA successfully', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        secret: 'TESTSECRET123',
        otpauthUrl: 'otpauth://totp/test',
        qrCodeDataUrl: 'data:image/png;base64,testdata',
      },
    });

    const enableSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: {} });

    render(
      <TwoFactorModal
        isOpen={true}
        onClose={onClose}
        user={mockUserDisabled}
        onStatusChange={onStatusChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('TESTSECRET123')).toBeDefined();
    });

    const codeInput = screen.getByPlaceholderText('123456');
    fireEvent.change(codeInput, { target: { value: '654321' } });

    const submitBtn = screen.getByRole('button', { name: /Activer la protection 2FA/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(enableSpy).toHaveBeenCalledWith('/auth/2fa/enable', { code: '654321' });
      expect(onStatusChange).toHaveBeenCalledWith(true);
    });
  });

  it('shows active 2FA view and can disable 2FA', async () => {
    const disableSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: {} });

    render(
      <TwoFactorModal
        isOpen={true}
        onClose={onClose}
        user={mockUserEnabled}
        onStatusChange={onStatusChange}
      />,
    );

    expect(screen.getByText(/2FA actuellement active/i)).toBeDefined();

    const codeInput = screen.getByPlaceholderText('123456');
    fireEvent.change(codeInput, { target: { value: '112233' } });

    const disableBtn = screen.getByRole('button', { name: /Désactiver la 2FA/i });
    fireEvent.click(disableBtn);

    await waitFor(() => {
      expect(disableSpy).toHaveBeenCalledWith('/auth/2fa/disable', { code: '112233' });
      expect(onStatusChange).toHaveBeenCalledWith(false);
    });
  });

  it('is an accessible dialog: named, closable by button and by Escape', () => {
    render(
      <TwoFactorModal
        isOpen={true}
        onClose={onClose}
        user={mockUserEnabled}
        onStatusChange={onStatusChange}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Double authentification (2FA)' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Fermer la boîte de dialogue' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
