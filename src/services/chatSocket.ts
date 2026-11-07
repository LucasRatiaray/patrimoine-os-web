import { io, type Socket } from 'socket.io-client';
import { API_URL, refreshAccessToken } from './apiClient';
import { useAuthStore } from '../store/authStore';
import type { ChatMessage } from '../types/chat';

type ServerEvents = { 'message:new': (message: ChatMessage) => void };
type SendAck = { ok: true; message: ChatMessage } | { ok: false; error: string };
type ClientEvents = {
  'message:send': (
    payload: { conversationId: string; content: string },
    ack: (response: SendAck) => void,
  ) => void;
};

export type ChatSocket = Socket<ServerEvents, ClientEvents>;

const AUTH_ERROR = 'Authentification requise.';

let socket: ChatSocket | null = null;

/**
 * Connexion Socket.IO unique de l'onglet (espace `/chat` de l'API). Le jeton
 * d'accès est relu à chaque (re)connexion ; s'il a expiré, il est renouvelé
 * puis la connexion est retentée une fois.
 */
export function getChatSocket(): ChatSocket {
  if (socket) return socket;

  const origin = new URL(API_URL).origin;
  const created: ChatSocket = io(`${origin}/chat`, {
    auth: (cb) => cb({ token: useAuthStore.getState().accessToken ?? '' }),
    transports: ['websocket'],
    autoConnect: false,
  });

  let retriedAuth = false;
  created.on('connect', () => {
    retriedAuth = false;
  });
  created.on('connect_error', (error) => {
    if (error.message !== AUTH_ERROR || retriedAuth || !useAuthStore.getState().user) return;
    retriedAuth = true;
    refreshAccessToken()
      .then(() => created.connect())
      .catch(() => undefined);
  });

  socket = created;
  return created;
}

/** Connecte la socket si l'utilisateur est connecté (jeton renouvelé au besoin). */
export async function ensureChatConnection(): Promise<ChatSocket> {
  const chat = getChatSocket();
  if (chat.connected || !useAuthStore.getState().user) return chat;
  if (!useAuthStore.getState().accessToken) {
    await refreshAccessToken().catch(() => undefined);
  }
  chat.connect();
  return chat;
}

/** Abonnement aux nouveaux messages ; renvoie la fonction de désabonnement. */
export function onChatMessage(listener: (message: ChatMessage) => void): () => void {
  const chat = getChatSocket();
  chat.on('message:new', listener);
  return () => {
    chat.off('message:new', listener);
  };
}

/** Envoi par la socket, avec accusé de réception du serveur. */
export function emitChatMessage(conversationId: string, content: string): Promise<ChatMessage> {
  const chat = getChatSocket();
  return new Promise((resolve, reject) => {
    chat
      .timeout(5000)
      .emit('message:send', { conversationId, content }, (timeoutError, response) => {
        if (timeoutError) reject(new Error("Le serveur n'a pas répondu."));
        else if (response.ok) resolve(response.message);
        else reject(new Error(response.error));
      });
  });
}

// La déconnexion du compte ferme la socket : un autre compte rouvrira la sienne.
useAuthStore.subscribe((state, previous) => {
  if (previous.user && !state.user && socket) {
    socket.disconnect();
  }
});
