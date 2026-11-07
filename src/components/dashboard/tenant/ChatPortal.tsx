import { useState, useEffect, useRef } from 'react';
import type { User } from '../../../types/api';
import type { ChatConversation } from '../../../types/chat';
import {
  fetchConversations,
  sendMessage,
  markConversationAsRead,
} from '../../../services/chatService';
import { MOCK_TENANTS } from '../../../mocks/tenantPortalDemoData';
import './ChatPortal.css';

interface ChatPortalProps {
  user: User;
  onUnreadChange?: () => void;
}

export default function ChatPortal({ user, onUnreadChange }: ChatPortalProps) {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
  }, [user]);

  useEffect(() => {
    if (selectedConvId) {
      // Mark conversation as read
      const role = user.role === 'TENANT' ? 'TENANT' : 'OWNER';
      markConversationAsRead(selectedConvId, role).then(() => {
        loadConversations();
        if (onUnreadChange) onUnreadChange();
      });
    }
  }, [selectedConvId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (messagesEndRef.current && typeof messagesEndRef.current.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [conversations, selectedConvId]);

  const loadConversations = async () => {
    const data = await fetchConversations();
    if (user.role === 'TENANT') {
      // Tenants only see their own conversation
      const tenant =
        MOCK_TENANTS.find((t) => t.email.toLowerCase() === user.email.toLowerCase()) ||
        MOCK_TENANTS[0];
      const tenantConv = data.filter((c) => c.tenantId === tenant.id);
      setConversations(tenantConv);
      if (tenantConv.length > 0 && !selectedConvId) {
        setSelectedConvId(tenantConv[0].id);
      }
    } else {
      setConversations(data);
      if (data.length > 0 && !selectedConvId) {
        setSelectedConvId(data[0].id);
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedConvId) return;

    const senderName = `${user.firstName} ${user.lastName}`;
    const senderRole = user.role === 'TENANT' ? 'TENANT' : 'OWNER';

    // Send message to mock database
    await sendMessage(selectedConvId, inputText.trim(), user.id, senderName, senderRole);
    setInputText('');
    await loadConversations();
    if (onUnreadChange) onUnreadChange();

    // Trigger mock auto-reply simulation to make chat alive
    const activeConv = conversations.find((c) => c.id === selectedConvId);
    if (activeConv) {
      setTimeout(async () => {
        const replyText =
          user.role === 'TENANT'
            ? "Bonjour, j'ai bien pris note de votre message. Je reviens vers vous très rapidement. Cordialement."
            : 'Merci pour votre réponse. Bonne journée.';
        const autoSenderId = user.role === 'TENANT' ? 'user-2' : activeConv.tenantId;
        const autoSenderName = user.role === 'TENANT' ? 'Jean Dupont' : activeConv.tenantName;
        const autoSenderRole = user.role === 'TENANT' ? 'OWNER' : 'TENANT';

        await sendMessage(selectedConvId, replyText, autoSenderId, autoSenderName, autoSenderRole);
        loadConversations();
        if (onUnreadChange) onUnreadChange();
      }, 2000);
    }
  };

  const formatMessageTime = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatMessageDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  };

  const getRecipientName = (conv: ChatConversation) => {
    return user.role === 'TENANT' ? 'Jean Dupont (Propriétaire)' : conv.tenantName;
  };

  const selectedConv = conversations.find((c) => c.id === selectedConvId);

  const filteredConversations = conversations.filter((conv) => {
    const recipient = getRecipientName(conv).toLowerCase();
    const property = conv.propertyName.toLowerCase();
    const query = searchTerm.toLowerCase();
    return recipient.includes(query) || property.includes(query);
  });

  return (
    <div className="chat-portal-container">
      {/* 1. Left Column: Conversations List */}
      <div className="chat-sidebar">
        <div className="chat-sidebar-header">
          <h2 className="chat-sidebar-title">Messages</h2>
          {user.role !== 'TENANT' && (
            <input
              type="text"
              placeholder="Rechercher une conversation..."
              className="chat-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          )}
        </div>

        <div className="chat-conversations-list">
          {filteredConversations.length === 0 ? (
            <div className="chat-empty-conversations">Aucune conversation trouvée.</div>
          ) : (
            filteredConversations.map((conv) => {
              const unread =
                user.role === 'TENANT'
                  ? conv.unreadCountByRole.TENANT
                  : conv.unreadCountByRole.OWNER;
              const lastMsg = conv.messages[conv.messages.length - 1];

              return (
                <div
                  key={conv.id}
                  className={`chat-conversation-item ${selectedConvId === conv.id ? 'chat-conversation-item--selected' : ''}`}
                  onClick={() => setSelectedConvId(conv.id)}
                >
                  <div className="conv-avatar">{getRecipientName(conv)[0]}</div>
                  <div className="conv-details">
                    <div className="conv-header">
                      <span className="conv-name">{getRecipientName(conv)}</span>
                      <span className="conv-time">
                        {lastMsg ? formatMessageTime(lastMsg.timestamp) : ''}
                      </span>
                    </div>
                    <span className="conv-property">{conv.propertyName}</span>
                    <p className="conv-snippet">{lastMsg ? lastMsg.content : 'Pas de message.'}</p>
                  </div>
                  {unread > 0 && <span className="conv-unread-badge">{unread}</span>}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Right Column: Messages Thread */}
      <div className="chat-window">
        {selectedConv ? (
          <>
            {/* Chat Window Header */}
            <div className="chat-window-header">
              <div className="chat-header-info">
                <div className="chat-header-avatar">{getRecipientName(selectedConv)[0]}</div>
                <div>
                  <h3 className="chat-header-name">{getRecipientName(selectedConv)}</h3>
                  <span className="chat-header-property">Bien : {selectedConv.propertyName}</span>
                </div>
              </div>
            </div>

            {/* Chat Messages Stream Area */}
            <div className="chat-messages-stream">
              {selectedConv.messages.length === 0 ? (
                <div className="chat-messages-empty">
                  Envoyez un message pour commencer la discussion.
                </div>
              ) : (
                selectedConv.messages.map((msg, index) => {
                  const isMe = msg.senderId === user.id;

                  // Simple logic to draw group headers by date
                  const prevMsg = index > 0 ? selectedConv.messages[index - 1] : null;
                  const showDateHeader =
                    !prevMsg ||
                    new Date(msg.timestamp).toDateString() !==
                      new Date(prevMsg.timestamp).toDateString();

                  return (
                    <div key={msg.id} className="message-block-wrapper">
                      {showDateHeader && (
                        <div className="chat-date-header">
                          <span>{formatMessageDate(msg.timestamp)}</span>
                        </div>
                      )}

                      <div
                        className={`message-bubble-row ${isMe ? 'message-bubble-row--me' : 'message-bubble-row--them'}`}
                      >
                        <div className="message-bubble-container">
                          {!isMe && <span className="message-sender-name">{msg.senderName}</span>}
                          <div className={`message-bubble ${isMe ? 'bubble--me' : 'bubble--them'}`}>
                            <p className="message-text">{msg.content}</p>
                            <span className="message-timestamp">
                              {formatMessageTime(msg.timestamp)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Input Box */}
            <form onSubmit={handleSendMessage} className="chat-input-bar">
              <input
                type="text"
                placeholder="Écrivez votre message..."
                className="chat-message-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                required
              />
              <button type="submit" className="chat-send-btn" title="Envoyer le message">
                ✈️
              </button>
            </form>
          </>
        ) : (
          <div className="chat-window-empty">
            <span className="chat-empty-icon">💬</span>
            <h3>Messagerie Instantanée</h3>
            <p>
              Sélectionnez une discussion pour commencer à échanger avec votre locataire ou
              propriétaire.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
