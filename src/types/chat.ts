export type ChatSenderRole = 'owner' | 'tenant' | 'admin';

export interface ChatMessage {
  id: string;
  conversationId: string;
  /** Absent si le compte de l'auteur a été supprimé */
  senderId?: string;
  senderName: string;
  senderRole: ChatSenderRole;
  content: string;
  timestamp: string; // ISO
}

/** Une conversation par bail, entre le propriétaire et le locataire. */
export interface ChatConversation {
  id: string;
  leaseId: string;
  /** Bail en cours : sinon la conversation est en lecture seule */
  active: boolean;
  propertyId: string;
  propertyName: string;
  tenantId: string;
  tenantName: string;
  ownerName: string;
  /** Interlocuteur de l'utilisateur connecté */
  counterpartName: string;
  unreadCount: number;
  lastMessage?: ChatMessage;
}

export interface UnreadCount {
  conversations: number;
  messages: number;
}
