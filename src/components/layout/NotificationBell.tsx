import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  type AppNotification,
  type NotificationType,
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { getApiErrorMessage } from '../../services/apiError';
import { Icon, type IconName } from '../ui/Icon';
import './NotificationBell.css';

const POLL_INTERVAL_MS = 60_000;

const TYPE_ICON: Record<NotificationType, IconName> = {
  incident: 'wrench',
  rent: 'euro',
  application: 'inbox',
};

const relative = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });

/** « à l’instant », « il y a 5 minutes », « hier », puis la date. */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return 'à l’instant';
  if (abs < 3_600) return relative.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return relative.format(Math.round(seconds / 3_600), 'hour');
  if (abs < 7 * 86_400) return relative.format(Math.round(seconds / 86_400), 'day');
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

interface NotificationBellProps {
  /** Ouvre la page liée à la notification. */
  onOpen: (notification: AppNotification) => void;
}

export default function NotificationBell({ onOpen }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const titleId = useId();

  const refreshCount = useCallback(() => {
    fetchUnreadNotificationCount()
      .then(setCount)
      .catch(() => undefined);
  }, []);

  // Pastille : au chargement, toutes les minutes et au retour sur l'onglet.
  useEffect(() => {
    refreshCount();
    const interval = setInterval(refreshCount, POLL_INTERVAL_MS);
    const onVisible = () => document.visibilityState === 'visible' && refreshCount();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshCount]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchNotifications();
      setItems(list.items);
      setCount(list.unreadCount);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger les notifications.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  // Panneau ouvert : chargement, fermeture au clic extérieur et sur Échap.
  useEffect(() => {
    if (!open) return;
    void load();
    const onPointer = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        close(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, load, close]);

  const handleOpenItem = (notification: AppNotification) => {
    if (notification.readAt === null) {
      setCount((c) => Math.max(0, c - 1));
      setItems(
        (prev) =>
          prev?.map((n) =>
            n.id === notification.id ? { ...n, readAt: new Date().toISOString() } : n,
          ) ?? prev,
      );
      void markNotificationRead(notification.id).catch(() => refreshCount());
    }
    close(false);
    onOpen(notification);
  };

  const handleReadAll = async () => {
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setItems((prev) => prev?.map((n) => ({ ...n, readAt: n.readAt ?? now })) ?? prev);
      setCount(0);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de tout marquer comme lu.'));
    }
  };

  const label =
    count === 0 ? 'Notifications' : `Notifications, ${count} non lue${count > 1 ? 's' : ''}`;

  return (
    <div className="notif">
      <button
        type="button"
        ref={buttonRef}
        className="icon-button notif-button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="bell" size={20} />
        {count > 0 && (
          <span className="notif-badge" aria-hidden="true">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className="notif-panel"
          role="region"
          aria-labelledby={titleId}
        >
          <div className="notif-head">
            <h2 id={titleId}>Notifications</h2>
            {count > 0 && (
              <button
                type="button"
                className="ui-btn ui-btn-ghost ui-btn-sm"
                onClick={() => void handleReadAll()}
              >
                Tout marquer comme lu
              </button>
            )}
          </div>

          {error && (
            <p className="notif-error" role="alert">
              <Icon name="alert" size={16} />
              {error}
            </p>
          )}

          {items === null && loading ? (
            <div className="notif-loading" aria-busy="true">
              {[1, 2, 3].map((i) => (
                <div key={i} className="ui-skeleton notif-skeleton" aria-hidden="true" />
              ))}
              <span className="sr-only">Chargement des notifications</span>
            </div>
          ) : items && items.length === 0 ? (
            <div className="notif-empty">
              <span className="notif-empty-icon" aria-hidden="true">
                <Icon name="bell" size={22} />
              </span>
              <p className="notif-empty-title">Aucune notification</p>
              <p>
                Vous serez prévenu ici des incidents, des relances de loyer et des candidatures.
              </p>
            </div>
          ) : (
            items && (
              <ul className="notif-list">
                {items.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      className={`notif-item${n.readAt === null ? ' is-unread' : ''}`}
                      aria-label={`${n.readAt === null ? 'Non lue : ' : ''}${n.title}. ${n.body}. ${timeAgo(n.createdAt)}`}
                      onClick={() => handleOpenItem(n)}
                    >
                      <span className={`notif-icon notif-icon-${n.type}`} aria-hidden="true">
                        <Icon name={TYPE_ICON[n.type]} size={18} />
                      </span>
                      <span className="notif-text">
                        <span className="notif-title">{n.title}</span>
                        <span className="notif-body">{n.body}</span>
                        <time className="notif-time" dateTime={n.createdAt}>
                          {timeAgo(n.createdAt)}
                        </time>
                      </span>
                      {n.readAt === null && <span className="notif-dot" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      )}
    </div>
  );
}
