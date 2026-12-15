// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import ChatPortal from './ChatPortal';
import {
  fetchConversations,
  fetchMessages,
  markConversationAsRead,
  sendMessage,
} from '../../../services/chatService';
import { onChatMessage } from '../../../services/chatSocket';
import type { User } from '../../../types/api';
import type { ChatConversation, ChatMessage } from '../../../types/chat';

vi.mock('../../../services/chatService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/chatService')>();
  return {
    ...actual,
    fetchConversations: vi.fn(),
    fetchMessages: vi.fn(),
    markConversationAsRead: vi.fn(),
    sendMessage: vi.fn(),
  };
});

vi.mock('../../../services/chatSocket', () => ({
  ensureChatConnection: vi.fn(() => Promise.resolve()),
  onChatMessage: vi.fn(() => () => undefined),
}));

const mockTenantUser: User = {
  id: 'user-tenant',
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
  ...mockTenantUser,
  id: 'user-owner',
  email: 'owner@example.com',
  firstName: 'Jean',
  lastName: 'Dupont',
  role: 'OWNER',
};

const message = (fields: Partial<ChatMessage>): ChatMessage => ({
  id: 'msg-1',
  conversationId: 'conv-1',
  senderId: 'user-owner',
  senderName: 'Jean Dupont',
  senderRole: 'owner',
  content: 'Bonjour Alice, tout se passe bien ?',
  timestamp: '2026-06-10T08:00:00.000Z',
  ...fields,
});

const conversation = (fields: Partial<ChatConversation> = {}): ChatConversation => ({
  id: 'conv-1',
  leaseId: 'lease-1',
  active: true,
  propertyId: 'prop-1',
  propertyName: 'Studio meublé proche campus',
  tenantId: 'tenant-1',
  tenantName: 'Alice Martin',
  ownerName: 'Jean Dupont',
  counterpartName: 'Jean Dupont',
  unreadCount: 1,
  lastMessage: message({}),
  ...fields,
});

describe('ChatPortal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchConversations).mockResolvedValue([conversation()]);
    vi.mocked(fetchMessages).mockResolvedValue([message({})]);
    vi.mocked(markConversationAsRead).mockResolvedValue();
  });

  afterEach(() => {
    cleanup();
  });

  it('opens the first conversation, shows its history and marks it as read', async () => {
    render(<ChatPortal user={mockTenantUser} />);

    expect(
      await screen.findByText('Bonjour Alice, tout se passe bien ?', { selector: '.message-text' }),
    ).toBeDefined();
    expect(screen.getAllByText('Jean Dupont (Propriétaire)').length).toBeGreaterThan(0);
    await waitFor(() => expect(markConversationAsRead).toHaveBeenCalledWith('conv-1'));
    expect(fetchMessages).toHaveBeenCalledWith('conv-1');
  });

  it('sends a message and shows it once', async () => {
    vi.mocked(sendMessage).mockResolvedValue(
      message({
        id: 'msg-2',
        senderId: 'user-tenant',
        senderName: 'Alice Martin',
        senderRole: 'tenant',
        content: 'Oui, merci !',
        timestamp: '2026-06-10T09:00:00.000Z',
      }),
    );
    render(<ChatPortal user={mockTenantUser} />);

    const input = (await screen.findByLabelText('Votre message')) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '  Oui, merci !  ' } });
    fireEvent.click(screen.getByRole('button', { name: /Envoyer le message/i }));

    await waitFor(() => expect(sendMessage).toHaveBeenCalledWith('conv-1', 'Oui, merci !'));
    expect(await screen.findAllByText('Oui, merci !')).toHaveLength(2); // fil + aperçu de la liste
    expect(input.value).toBe('');
  });

  it('appends messages pushed in real time without duplicates', async () => {
    render(<ChatPortal user={mockTenantUser} />);
    await screen.findByText('Bonjour Alice, tout se passe bien ?', { selector: '.message-text' });

    const listener = vi.mocked(onChatMessage).mock.calls.at(-1)![0];
    const pushed = message({
      id: 'msg-3',
      content: 'Le plombier passe demain.',
      timestamp: '2026-06-10T10:00:00.000Z',
    });
    act(() => {
      listener(pushed);
      listener(pushed);
    });

    expect(
      await screen.findAllByText('Le plombier passe demain.', { selector: '.message-text' }),
    ).toHaveLength(1);
  });

  it('keeps a conversation of a terminated lease read-only', async () => {
    vi.mocked(fetchConversations).mockResolvedValue([conversation({ active: false })]);
    render(<ChatPortal user={mockOwnerUser} />);

    expect(await screen.findByText(/conservée en lecture seule/i)).toBeDefined();
    expect(screen.queryByLabelText('Votre message')).toBeNull();
  });

  it('explains when there is no conversation yet', async () => {
    vi.mocked(fetchConversations).mockResolvedValue([]);
    render(<ChatPortal user={mockOwnerUser} />);

    expect(await screen.findByText(/chaque bail en cours ouvre une conversation/i)).toBeDefined();
  });

  it('goes back to the list and keeps the focus on the conversation just left', async () => {
    render(<ChatPortal user={mockTenantUser} />);
    const back = await screen.findByRole('button', { name: 'Retour aux conversations' });

    fireEvent.click(back);

    expect(screen.queryByRole('log')).toBeNull();
    expect(document.activeElement?.getAttribute('data-conversation')).toBe('conv-1');

    fireEvent.click(document.activeElement as HTMLElement);
    expect(await screen.findByRole('log', { name: 'Messages de la conversation' })).toBeDefined();
  });

  it('scrolls the message list only, never the whole page', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<ChatPortal user={mockTenantUser} />);

    const stream = await screen.findByRole('log');
    Object.defineProperty(stream, 'scrollHeight', { value: 900 });
    const push = vi.mocked(onChatMessage).mock.calls.at(-1)![0];
    act(() => push(message({ id: 'msg-9', content: 'Dernier message' })));

    expect(stream.scrollTop).toBe(900);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
