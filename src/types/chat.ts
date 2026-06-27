export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string; // ISO format
  isRead: boolean;
}

export interface ChatConversation {
  id: string;
  tenantId: string;
  tenantName: string;
  propertyId: string;
  propertyName: string;
  messages: ChatMessage[];
  lastMessageAt: string; // ISO format
  unreadCountByRole: {
    OWNER: number;
    TENANT: number;
  };
}
