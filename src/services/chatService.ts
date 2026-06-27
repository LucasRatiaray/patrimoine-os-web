import type { ChatConversation, ChatMessage } from '../types/chat';

const DEFAULT_CONVERSATIONS: ChatConversation[] = [
  {
    id: 'conv-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-2',
    propertyName: 'Studio meublé proche campus',
    lastMessageAt: '2026-06-25T14:32:00Z',
    unreadCountByRole: {
      OWNER: 1, // 1 unread message for the owner
      TENANT: 0,
    },
    messages: [
      {
        id: 'msg-1',
        senderId: 'user-2',
        senderName: 'Jean Dupont',
        content: "Bonjour Alice, j'espère que vous êtes bien installée dans le studio.",
        timestamp: '2026-06-25T10:00:00Z',
        isRead: true,
      },
      {
        id: 'msg-2',
        senderId: 'tenant-1',
        senderName: 'Alice Martin',
        content: 'Bonjour Jean, oui tout se passe très bien, le logement est super !',
        timestamp: '2026-06-25T10:15:00Z',
        isRead: true,
      },
      {
        id: 'msg-3',
        senderId: 'tenant-1',
        senderName: 'Alice Martin',
        content:
          "Pouvez-vous m'indiquer où se trouvent les compteurs d'eau individuels s'il vous plaît ?",
        timestamp: '2026-06-25T14:32:00Z',
        isRead: false,
      },
    ],
  },
  {
    id: 'conv-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-4',
    propertyName: 'Maison individuelle avec jardin',
    lastMessageAt: '2026-06-24T09:12:00Z',
    unreadCountByRole: {
      OWNER: 0,
      TENANT: 0,
    },
    messages: [
      {
        id: 'msg-4',
        senderId: 'tenant-2',
        senderName: 'Jean Valjean',
        content: "Bonjour, j'ai bien reçu la quittance pour le mois de mai. Merci beaucoup.",
        timestamp: '2026-06-24T09:00:00Z',
        isRead: true,
      },
      {
        id: 'msg-5',
        senderId: 'user-2',
        senderName: 'Jean Dupont',
        content: "Bonjour Jean. De rien, c'est automatique ! Bonne journée à vous.",
        timestamp: '2026-06-24T09:12:00Z',
        isRead: true,
      },
    ],
  },
];

const LOCAL_STORAGE_KEY = 'patrimoineos_conversations';

const loadConversationsFromStorage = (): ChatConversation[] => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error('Failed to parse conversations', e);
      }
    }
  }
  return JSON.parse(JSON.stringify(DEFAULT_CONVERSATIONS));
};

export const MOCK_CONVERSATIONS: ChatConversation[] = loadConversationsFromStorage();

export const saveConversations = () => {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_CONVERSATIONS));
  }
};

// For test verification
export function resetMockConversations() {
  MOCK_CONVERSATIONS.length = 0;
  const cloned = JSON.parse(JSON.stringify(DEFAULT_CONVERSATIONS));
  MOCK_CONVERSATIONS.push(...cloned);

  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  }
}

export function fetchConversations(): Promise<ChatConversation[]> {
  return Promise.resolve([...MOCK_CONVERSATIONS]);
}

export function markConversationAsRead(
  conversationId: string,
  readerRole: 'OWNER' | 'TENANT',
): Promise<ChatConversation | null> {
  const conv = MOCK_CONVERSATIONS.find((c) => c.id === conversationId);
  if (!conv) return Promise.resolve(null);

  if (readerRole === 'OWNER') {
    conv.unreadCountByRole.OWNER = 0;
  } else {
    conv.unreadCountByRole.TENANT = 0;
  }

  // Also mark individual messages as read
  conv.messages = conv.messages.map((msg) => {
    // If the sender is different from the reader, mark it read
    // But since it is mock, we can just mark all read
    return { ...msg, isRead: true };
  });

  saveConversations();
  return Promise.resolve({ ...conv });
}

export function sendMessage(
  conversationId: string,
  content: string,
  senderId: string,
  senderName: string,
  senderRole: 'OWNER' | 'TENANT',
): Promise<ChatConversation | null> {
  const conv = MOCK_CONVERSATIONS.find((c) => c.id === conversationId);
  if (!conv) return Promise.resolve(null);

  const newMsg: ChatMessage = {
    id: `msg-${Date.now()}`,
    senderId,
    senderName,
    content,
    timestamp: new Date().toISOString(),
    isRead: false,
  };

  conv.messages.push(newMsg);
  conv.lastMessageAt = newMsg.timestamp;

  // Increment unread count for the recipient role
  if (senderRole === 'OWNER') {
    conv.unreadCountByRole.TENANT += 1;
  } else {
    conv.unreadCountByRole.OWNER += 1;
  }

  saveConversations();
  return Promise.resolve({ ...conv });
}

export function getUnreadConversationsCount(userRole: 'OWNER' | 'TENANT'): number {
  return MOCK_CONVERSATIONS.reduce((sum, conv) => {
    const unread =
      userRole === 'OWNER' ? conv.unreadCountByRole.OWNER : conv.unreadCountByRole.TENANT;
    return sum + (unread > 0 ? 1 : 0);
  }, 0);
}
