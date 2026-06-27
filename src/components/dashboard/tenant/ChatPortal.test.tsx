// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import ChatPortal from './ChatPortal';
import { resetMockConversations } from '../../../services/chatService';
import type { User } from '../../../types/api';

const mockTenantUser: User = {
  id: 'tenant-1',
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

describe('ChatPortal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetMockConversations();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders conversations sidebar and active chat header for tenant', async () => {
    const onUnreadChangeSpy = vi.fn();
    render(<ChatPortal user={mockTenantUser} onUnreadChange={onUnreadChangeSpy} />);

    // Renders messages header
    expect(screen.getByText('Messages')).toBeDefined();

    // Wait for active conversation messages to load
    expect(
      (await screen.findAllByText((_, node) => (node?.textContent || '').includes('installée')))
        .length,
    ).toBeGreaterThan(0);
    expect(
      (await screen.findAllByText((_, node) => (node?.textContent || '').includes('compteurs')))
        .length,
    ).toBeGreaterThan(0);

    // Renders active conversation header elements
    expect(screen.getAllByText(/Jean Dupont/i).length).toBeGreaterThan(0);

    // Should call onUnreadChange because it marks read on load
    await waitFor(() => {
      expect(onUnreadChangeSpy).toHaveBeenCalled();
    });
  });

  it('allows sending a message and triggers simulated auto-reply', async () => {
    render(<ChatPortal user={mockTenantUser} />);

    // Locate message input after conversation loads
    const input = (await screen.findByPlaceholderText(
      /Écrivez votre message.../i,
    )) as HTMLInputElement;
    expect(input).toBeDefined();

    // Fill message content
    fireEvent.change(input, { target: { value: 'Test message sending' } });

    // Submit message form
    const sendForm = input.closest('form');
    expect(sendForm).toBeDefined();
    fireEvent.submit(sendForm!);

    // Start fake timers and fast-forward to trigger mock reply simulation (2 seconds)
    vi.useFakeTimers();
    await vi.advanceTimersByTimeAsync(2500);

    // Verify both messages are in the DOM
    expect(screen.getAllByText('Test message sending').length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Bonjour, j'ai bien pris note de votre message/i).length,
    ).toBeGreaterThan(0);

    vi.useRealTimers();
  });

  it('displays multiple active conversations with search filter for owners', async () => {
    const { container } = render(<ChatPortal user={mockOwnerUser} />);

    // Wait for the conversation list to render
    await screen.findByText('Jean Valjean');

    // Search bar is displayed for owners
    const searchInput = screen.getByPlaceholderText(
      /Rechercher une conversation.../i,
    ) as HTMLInputElement;
    expect(searchInput).toBeDefined();

    // Renders all mock conversations in sidebar container
    const listContainer = container.querySelector('.chat-conversations-list');
    expect(listContainer).toBeDefined();

    expect(listContainer?.textContent).toContain('Alice Martin');
    expect(listContainer?.textContent).toContain('Jean Valjean');

    // Filter list
    fireEvent.change(searchInput, { target: { value: 'Valjean' } });

    expect(listContainer?.textContent).toContain('Jean Valjean');
    expect(listContainer?.textContent).not.toContain('Alice Martin');
  });
});
