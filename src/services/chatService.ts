import { apiClient } from './apiClient';
import { emitChatMessage, getChatSocket } from './chatSocket';
import type { ChatConversation, ChatMessage, UnreadCount } from '../types/chat';

export const MESSAGES_PAGE_SIZE = 50;
export const MAX_MESSAGE_LENGTH = 2000;

/** Une conversation par bail en cours (ou terminé, s'il a des messages). */
export async function fetchConversations(): Promise<ChatConversation[]> {
  const response = await apiClient.get<ChatConversation[]>('/conversations');
  return response.data;
}

/** Messages du plus ancien au plus récent ; `before` remonte l'historique. */
export async function fetchMessages(
  conversationId: string,
  before?: string,
): Promise<ChatMessage[]> {
  const response = await apiClient.get<ChatMessage[]>(`/conversations/${conversationId}/messages`, {
    params: { limit: MESSAGES_PAGE_SIZE, ...(before ? { before } : {}) },
  });
  return response.data;
}

/**
 * Envoie par la socket quand elle est connectée (accusé de réception), sinon
 * par l'API REST. Dans les deux cas, le message est poussé aux participants.
 */
export async function sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
  if (getChatSocket().connected) {
    return emitChatMessage(conversationId, content);
  }
  const response = await apiClient.post<ChatMessage>(`/conversations/${conversationId}/messages`, {
    content,
  });
  return response.data;
}

/** Émis quand le nombre de non-lus change (la pastille du menu se met à jour). */
export const UNREAD_CHANGED_EVENT = 'chat:unread-changed';

export async function markConversationAsRead(conversationId: string): Promise<void> {
  await apiClient.post(`/conversations/${conversationId}/read`);
  window.dispatchEvent(new Event(UNREAD_CHANGED_EVENT));
}

export async function fetchUnreadCount(): Promise<UnreadCount> {
  const response = await apiClient.get<UnreadCount>('/conversations/unread-count');
  return response.data;
}
