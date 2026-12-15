import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from '../../ui/Icon';
import type { User } from '../../../types/api';
import type { ChatConversation, ChatMessage } from '../../../types/chat';
import {
  MAX_MESSAGE_LENGTH,
  MESSAGES_PAGE_SIZE,
  fetchConversations,
  fetchMessages,
  markConversationAsRead,
  sendMessage,
} from '../../../services/chatService';
import { ensureChatConnection, onChatMessage } from '../../../services/chatSocket';
import { getApiErrorMessage } from '../../../services/apiError';
import './ChatPortal.css';

interface ChatPortalProps {
  user: User;
  onUnreadChange?: () => void;
}

/** Ajoute des messages sans doublon (l'expéditeur reçoit aussi son propre message). */
const mergeMessages = (current: ChatMessage[], incoming: ChatMessage[]) => {
  const known = new Set(current.map((m) => m.id));
  return [...current, ...incoming.filter((m) => !known.has(m.id))].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp),
  );
};

export default function ChatPortal({ user, onUnreadChange }: ChatPortalProps) {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [inputText, setInputText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const streamRef = useRef<HTMLDivElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  // La première conversation s'ouvre seule, une fois : pas quand on revient à la liste.
  const autoOpened = useRef(false);
  // Conversation ouverte, lue par l'écouteur temps réel sans le réabonner.
  const selectedRef = useRef<string | null>(null);
  useEffect(() => {
    selectedRef.current = selectedConvId;
  }, [selectedConvId]);

  const loadConversations = useCallback(async () => {
    try {
      const data = await fetchConversations();
      setConversations(data);
      if (!autoOpened.current && data.length > 0) {
        autoOpened.current = true;
        setSelectedConvId((current) => current ?? data[0].id);
      }
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger vos conversations.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const markRead = useCallback(
    (conversationId: string) => {
      markConversationAsRead(conversationId)
        .then(() => {
          setConversations((list) =>
            list.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)),
          );
          onUnreadChange?.();
        })
        .catch(() => undefined);
    },
    [onUnreadChange],
  );

  useEffect(() => {
    void loadConversations();
    void ensureChatConnection();
  }, [loadConversations]);

  // Ouverture d'une conversation : historique récent, puis marquée lue.
  useEffect(() => {
    if (!selectedConvId) return;
    let cancelled = false;
    setMessages([]);
    fetchMessages(selectedConvId)
      .then((page) => {
        if (cancelled) return;
        setMessages(page);
        setHasOlder(page.length === MESSAGES_PAGE_SIZE);
        markRead(selectedConvId);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err, 'Impossible de charger les messages.'));
      });
    return () => {
      cancelled = true;
    };
  }, [selectedConvId, markRead]);

  // Temps réel : messages poussés par le serveur.
  useEffect(
    () =>
      onChatMessage((message) => {
        const isOpen = message.conversationId === selectedRef.current;
        const isMine = message.senderId === user.id;
        if (isOpen) {
          setMessages((current) => mergeMessages(current, [message]));
          if (!isMine) markRead(message.conversationId);
        }

        setConversations((list) => {
          if (!list.some((c) => c.id === message.conversationId)) {
            void loadConversations();
            return list;
          }
          return list
            .map((c) =>
              c.id === message.conversationId
                ? {
                    ...c,
                    lastMessage: message,
                    unreadCount: isOpen || isMine ? c.unreadCount : c.unreadCount + 1,
                  }
                : c,
            )
            .sort((a, b) =>
              (b.lastMessage?.timestamp ?? '').localeCompare(a.lastMessage?.timestamp ?? ''),
            );
        });
        if (!isOpen && !isMine) onUnreadChange?.();
      }),
    [user.id, markRead, loadConversations, onUnreadChange],
  );

  useEffect(() => {
    // Seul le fil défile : scrollIntoView ferait aussi défiler toute la page.
    if (streamRef.current) streamRef.current.scrollTop = streamRef.current.scrollHeight;
  }, [messages.length, selectedConvId]);

  // Sur téléphone, un seul volet est visible : le focus suit celui qui s'affiche.
  const openConversation = (id: string) => {
    flushSync(() => setSelectedConvId(id));
    if (backButtonRef.current?.offsetParent) backButtonRef.current.focus();
  };

  const backToList = () => {
    const previous = selectedConvId;
    flushSync(() => setSelectedConvId(null));
    const items = sidebarRef.current?.querySelectorAll<HTMLElement>('[data-conversation]') ?? [];
    Array.from(items)
      .find((item) => item.dataset.conversation === previous)
      ?.focus();
  };

  const loadOlder = async () => {
    if (!selectedConvId || messages.length === 0) return;
    try {
      const page = await fetchMessages(selectedConvId, messages[0].timestamp);
      setMessages((current) => mergeMessages(page, current));
      setHasOlder(page.length === MESSAGES_PAGE_SIZE);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger les messages précédents.'));
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = inputText.trim();
    if (!content || !selectedConvId || sending) return;

    setSending(true);
    setError('');
    try {
      const message = await sendMessage(selectedConvId, content);
      setMessages((current) => mergeMessages(current, [message]));
      setConversations((list) =>
        list.map((c) => (c.id === selectedConvId ? { ...c, lastMessage: message } : c)),
      );
      setInputText('');
    } catch (err) {
      setError(getApiErrorMessage(err, "Impossible d'envoyer le message."));
    } finally {
      setSending(false);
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

  const recipientLabel = (conv: ChatConversation) =>
    user.role === 'TENANT' ? `${conv.counterpartName} (Propriétaire)` : conv.counterpartName;

  const selectedConv = conversations.find((c) => c.id === selectedConvId);

  const query = searchTerm.toLowerCase();
  const filteredConversations = conversations.filter(
    (conv) =>
      conv.counterpartName.toLowerCase().includes(query) ||
      conv.propertyName.toLowerCase().includes(query),
  );

  return (
    <div
      className={`chat-portal-container ${selectedConv || (error && conversations.length === 0) ? 'chat-portal-container--open' : ''}`}
    >
      <div className="chat-sidebar" ref={sidebarRef}>
        <div className="chat-sidebar-header">
          <h2 className="chat-sidebar-title">Messages</h2>
          {user.role !== 'TENANT' && (
            <input
              type="text"
              placeholder="Rechercher une conversation..."
              aria-label="Rechercher une conversation"
              className="chat-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          )}
        </div>

        <div className="chat-conversations-list">
          {loading ? (
            <div className="chat-empty-conversations">Chargement...</div>
          ) : filteredConversations.length === 0 ? (
            <div className="chat-empty-conversations">
              {user.role === 'TENANT'
                ? 'Aucune conversation : elle s’ouvre avec votre bailleur dès que votre bail est enregistré.'
                : 'Aucune conversation : chaque bail en cours ouvre une conversation avec son locataire.'}
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <button
                type="button"
                key={conv.id}
                className={`chat-conversation-item ${selectedConvId === conv.id ? 'chat-conversation-item--selected' : ''}`}
                aria-pressed={selectedConvId === conv.id}
                data-conversation={conv.id}
                onClick={() => openConversation(conv.id)}
              >
                <div className="conv-avatar" aria-hidden="true">
                  {conv.counterpartName[0] ?? '?'}
                </div>
                <div className="conv-details">
                  <div className="conv-header">
                    <span className="conv-name">{recipientLabel(conv)}</span>
                    <span className="conv-time">
                      {conv.lastMessage ? formatMessageTime(conv.lastMessage.timestamp) : ''}
                    </span>
                  </div>
                  <span className="conv-property">
                    {conv.propertyName}
                    {!conv.active && ' · bail terminé'}
                  </span>
                  <p className="conv-snippet">
                    {conv.lastMessage ? conv.lastMessage.content : 'Pas de message.'}
                  </p>
                </div>
                {conv.unreadCount > 0 && (
                  <span
                    className="conv-unread-badge"
                    aria-label={`${conv.unreadCount} message(s) non lu(s)`}
                  >
                    {conv.unreadCount}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      <div className="chat-window">
        {selectedConv ? (
          <>
            <div className="chat-window-header">
              <div className="chat-header-info">
                <button
                  type="button"
                  ref={backButtonRef}
                  className="chat-back-btn"
                  aria-label="Retour aux conversations"
                  onClick={backToList}
                >
                  <Icon name="arrowRight" size={18} />
                </button>
                <div className="chat-header-avatar" aria-hidden="true">
                  {selectedConv.counterpartName[0] ?? '?'}
                </div>
                <div>
                  <h2 className="chat-header-name">{recipientLabel(selectedConv)}</h2>
                  <span className="chat-header-property">Bien : {selectedConv.propertyName}</span>
                </div>
              </div>
            </div>

            {/* Zone défilante : focalisable pour être lue au clavier (flèches). */}
            <div
              className="chat-messages-stream"
              role="log"
              aria-label="Messages de la conversation"
              tabIndex={0}
              ref={streamRef}
            >
              {hasOlder && (
                <button type="button" className="chat-load-older" onClick={() => void loadOlder()}>
                  Charger les messages précédents
                </button>
              )}
              {messages.length === 0 ? (
                <div className="chat-messages-empty">
                  Envoyez un message pour commencer la discussion.
                </div>
              ) : (
                messages.map((msg, index) => {
                  const isMe = msg.senderId === user.id;
                  const prevMsg = index > 0 ? messages[index - 1] : null;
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
            </div>

            {error && (
              <div className="chat-error-banner" role="alert">
                {error}
              </div>
            )}

            {selectedConv.active ? (
              <form onSubmit={handleSendMessage} className="chat-input-bar">
                <input
                  type="text"
                  placeholder="Écrivez votre message..."
                  aria-label="Votre message"
                  className="chat-message-input"
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  className="chat-send-btn"
                  title="Envoyer le message"
                  aria-label="Envoyer le message"
                  disabled={sending}
                >
                  <Icon name="send" size={18} />
                </button>
              </form>
            ) : (
              <p className="chat-readonly-note">
                Le bail est terminé : cette conversation est conservée en lecture seule.
              </p>
            )}
          </>
        ) : (
          <div className="chat-window-empty">
            <span className="chat-empty-icon">
              <Icon name="chat" size={16} />
            </span>
            <h2>Messagerie instantanée</h2>
            {error ? (
              <p role="alert">{error}</p>
            ) : (
              <p>
                Sélectionnez une discussion pour commencer à échanger avec votre locataire ou
                propriétaire.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
