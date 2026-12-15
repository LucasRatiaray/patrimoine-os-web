// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../types/chat';
import type { User } from '../types/api';

type Handler = (...args: unknown[]) => void;

const socket = {
  connected: false,
  handlers: new Map<string, Handler>(),
  on: vi.fn((event: string, handler: Handler) => {
    socket.handlers.set(event, handler);
  }),
  off: vi.fn(),
  connect: vi.fn(),
  disconnect: vi.fn(),
  timeout: vi.fn(() => socket),
  emit: vi.fn(),
};
const io = vi.fn((..._args: unknown[]) => socket);
const refreshAccessToken = vi.fn();

vi.mock('socket.io-client', () => ({ io: (...args: unknown[]) => io(...args) }));
vi.mock('./apiClient', () => ({
  API_URL: 'https://api.exemple.fr/api/v1',
  refreshAccessToken: () => refreshAccessToken(),
}));

const user = { id: 'u1', role: 'OWNER' } as User;
const message = { id: 'm1', content: 'Bonjour' } as ChatMessage;

/** La socket est unique par onglet : chaque test repart d'un module neuf. */
async function load({ signedIn = true, token = 'jeton' as string | null } = {}) {
  vi.resetModules();
  const { useAuthStore } = await import('../store/authStore');
  useAuthStore.setState({ user: signedIn ? user : null, accessToken: token });
  return { ...(await import('./chatSocket')), useAuthStore };
}

beforeEach(() => {
  vi.clearAllMocks();
  socket.connected = false;
  socket.handlers.clear();
  refreshAccessToken.mockResolvedValue('nouveau');
});

describe('connexion de la messagerie', () => {
  it('ouvre une seule socket et relit le jeton à chaque connexion', async () => {
    const { getChatSocket, useAuthStore } = await load();
    expect(getChatSocket()).toBe(getChatSocket());
    expect(io).toHaveBeenCalledTimes(1);

    const [url, options] = io.mock.calls[0] as unknown as [
      string,
      { auth: (cb: (data: unknown) => void) => void },
    ];
    expect(url).toBe('https://api.exemple.fr/chat');

    useAuthStore.setState({ accessToken: 'renouvelé' });
    const send = vi.fn();
    options.auth(send);
    expect(send).toHaveBeenCalledWith({ token: 'renouvelé' });
  });

  it('ne se connecte pas sans utilisateur', async () => {
    const { ensureChatConnection } = await load({ signedIn: false });
    await ensureChatConnection();
    expect(socket.connect).not.toHaveBeenCalled();
  });

  it('renouvelle le jeton absent avant de se connecter', async () => {
    const { ensureChatConnection } = await load({ token: null });
    await ensureChatConnection();
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it('retente une seule fois quand le jeton est refusé', async () => {
    const { getChatSocket } = await load();
    getChatSocket();
    const fail = socket.handlers.get('connect_error')!;

    fail(new Error('Authentification requise.'));
    fail(new Error('Authentification requise.'));
    await vi.waitFor(() => expect(socket.connect).toHaveBeenCalledTimes(1));
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);

    // Une connexion réussie autorise une nouvelle tentative plus tard.
    socket.handlers.get('connect')!();
    fail(new Error('Authentification requise.'));
    expect(refreshAccessToken).toHaveBeenCalledTimes(2);
  });

  it('ne renouvelle pas le jeton pour une panne réseau', async () => {
    const { getChatSocket } = await load();
    getChatSocket();
    socket.handlers.get('connect_error')!(new Error('websocket error'));
    expect(refreshAccessToken).not.toHaveBeenCalled();
  });

  it('ferme la socket à la déconnexion du compte', async () => {
    const { getChatSocket, useAuthStore } = await load();
    getChatSocket();
    useAuthStore.setState({ user: null });
    expect(socket.disconnect).toHaveBeenCalledTimes(1);
  });
});

describe('échange de messages', () => {
  it('arrête d’écouter après le désabonnement', async () => {
    const { onChatMessage } = await load();
    const listener = vi.fn();
    onChatMessage(listener)();
    expect(socket.on).toHaveBeenCalledWith('message:new', listener);
    expect(socket.off).toHaveBeenCalledWith('message:new', listener);
  });

  it.each([
    ['confirmé', [null, { ok: true, message }], null],
    ['refusé', [null, { ok: false, error: 'Bail terminé.' }], 'Bail terminé.'],
    ['sans réponse', [new Error('timeout')], "Le serveur n'a pas répondu."],
  ])('traite un envoi %s', async (_cas, ack, error) => {
    const { emitChatMessage } = await load();
    socket.emit.mockImplementation((_event: string, _payload: unknown, reply: Handler) =>
      reply(...(ack as unknown[])),
    );
    const sending = emitChatMessage('c1', 'Bonjour');
    if (error) await expect(sending).rejects.toThrow(error);
    else await expect(sending).resolves.toEqual(message);
  });
});
