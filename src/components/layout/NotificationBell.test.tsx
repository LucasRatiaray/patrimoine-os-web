// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import NotificationBell, { timeAgo } from './NotificationBell';
import {
  type AppNotification,
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';

vi.mock('../../services/notificationService', () => ({
  fetchNotifications: vi.fn(),
  fetchUnreadNotificationCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

const incident: AppNotification = {
  id: 'n1',
  type: 'incident',
  title: 'Nouvel incident : Fuite sous l’évier',
  body: 'Chloé Bernard · Studio Croix-Rousse',
  target: { incidentId: 'i1' },
  readAt: null,
  createdAt: new Date().toISOString(),
};
const application: AppNotification = {
  id: 'n2',
  type: 'application',
  title: 'Nouvelle candidature : T2 Confluence',
  body: 'Léa Martin · Infirmière',
  target: { applicationId: 'a1' },
  readAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T09:00:00.000Z',
};

describe('NotificationBell', () => {
  beforeEach(() => {
    vi.mocked(fetchUnreadNotificationCount).mockResolvedValue(1);
    vi.mocked(fetchNotifications).mockResolvedValue({
      items: [incident, application],
      unreadCount: 1,
    });
    vi.mocked(markNotificationRead).mockResolvedValue();
    vi.mocked(markAllNotificationsRead).mockResolvedValue();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('annonce le nombre de notifications non lues', async () => {
    render(<NotificationBell onOpen={vi.fn()} />);

    expect(await screen.findByRole('button', { name: 'Notifications, 1 non lue' })).toBeDefined();
  });

  it('liste les notifications à l’ouverture, les non lues signalées', async () => {
    render(<NotificationBell onOpen={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: /Notifications/ }));

    const panel = await screen.findByRole('region', { name: 'Notifications' });
    expect(
      await within(panel).findByRole('button', {
        name: /^Non lue :\s*Nouvel incident : Fuite sous l’évier.*Chloé Bernard · Studio Croix-Rousse.*à l’instant$/,
      }),
    ).toBeDefined();
    expect(within(panel).getByRole('button', { name: /^Nouvelle candidature/ })).toBeDefined();
  });

  it('ouvre la notification, la marque comme lue et ferme le panneau', async () => {
    const onOpen = vi.fn();
    render(<NotificationBell onOpen={onOpen} />);

    fireEvent.click(await screen.findByRole('button', { name: /Notifications/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Nouvel incident/ }));

    expect(onOpen).toHaveBeenCalledWith(incident);
    expect(markNotificationRead).toHaveBeenCalledWith('n1');
    expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeDefined();
  });

  it('marque tout comme lu', async () => {
    render(<NotificationBell onOpen={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: /Notifications/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Tout marquer comme lu' }));

    await waitFor(() => expect(markAllNotificationsRead).toHaveBeenCalled());
    expect(await screen.findByRole('button', { name: /^Nouvel incident/ })).toBeDefined();
  });

  it('se ferme sur Échap et rend le focus à la cloche', async () => {
    render(<NotificationBell onOpen={vi.fn()} />);

    const bell = await screen.findByRole('button', { name: /Notifications/ });
    fireEvent.click(bell);
    await screen.findByRole('region', { name: 'Notifications' });

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();
    expect(document.activeElement).toBe(bell);
  });

  it('affiche un état vide', async () => {
    vi.mocked(fetchUnreadNotificationCount).mockResolvedValue(0);
    vi.mocked(fetchNotifications).mockResolvedValue({ items: [], unreadCount: 0 });
    render(<NotificationBell onOpen={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));

    expect(await screen.findByText('Aucune notification')).toBeDefined();
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-12-13T12:00:00Z').getTime();

  it('donne une durée relative en français', () => {
    expect(timeAgo('2026-12-13T11:59:30Z', now)).toBe('à l’instant');
    expect(timeAgo('2026-12-13T11:55:00Z', now)).toBe('il y a 5 minutes');
    expect(timeAgo('2026-12-13T09:00:00Z', now)).toBe('il y a 3 heures');
    expect(timeAgo('2026-12-12T12:00:00Z', now)).toBe('hier');
  });
});
