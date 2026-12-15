// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import {
  fetchMessages,
  markConversationAsRead,
  sendMessage,
  UNREAD_CHANGED_EVENT,
} from './chatService';
import { emitChatMessage, getChatSocket } from './chatSocket';

vi.mock('./chatSocket', () => ({ emitChatMessage: vi.fn(), getChatSocket: vi.fn() }));

const connected = (value: boolean) =>
  vi.mocked(getChatSocket).mockReturnValue({ connected: value } as never);

beforeEach(() => vi.restoreAllMocks());

describe('chatService', () => {
  it('envoie par la socket quand elle est connectée', async () => {
    connected(true);
    vi.mocked(emitChatMessage).mockResolvedValue({ id: 'm1' } as never);
    const post = vi.spyOn(apiClient, 'post');

    await expect(sendMessage('c1', 'Bonjour')).resolves.toEqual({ id: 'm1' });
    expect(post).not.toHaveBeenCalled();
  });

  it('passe par l’API quand la socket est coupée', async () => {
    connected(false);
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'm2' } });

    await expect(sendMessage('c1', 'Bonjour')).resolves.toEqual({ id: 'm2' });
    expect(post).toHaveBeenCalledWith('/conversations/c1/messages', { content: 'Bonjour' });
  });

  it('remonte l’historique avant un message donné', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] });
    await fetchMessages('c1');
    await fetchMessages('c1', 'm10');
    expect(get.mock.calls.map(([, config]) => config?.params)).toEqual([
      { limit: 50 },
      { limit: 50, before: 'm10' },
    ]);
  });

  it('prévient le menu quand une conversation est lue, pas en cas d’échec', async () => {
    const listener = vi.fn();
    window.addEventListener(UNREAD_CHANGED_EVENT, listener);
    const post = vi.spyOn(apiClient, 'post').mockRejectedValueOnce(new Error('Network Error'));

    await expect(markConversationAsRead('c1')).rejects.toThrow();
    expect(listener).not.toHaveBeenCalled();

    post.mockResolvedValueOnce({ data: undefined });
    await markConversationAsRead('c1');
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(UNREAD_CHANGED_EVENT, listener);
  });
});
