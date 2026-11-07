import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import MainLayout from './MainLayout';

// Pas de connexion réelle à l'API ni au temps réel dans ces tests.
vi.mock('../../services/chatSocket', () => ({
  ensureChatConnection: vi.fn(() => Promise.resolve()),
  onChatMessage: vi.fn(() => () => undefined),
}));

vi.mock('../../services/chatService', () => ({
  UNREAD_CHANGED_EVENT: 'chat:unread-changed',
  fetchUnreadCount: vi.fn(() => Promise.resolve({ conversations: 0, messages: 0 })),
}));

// Mock themeStore so we don't depend on actual Zustand store persisted values
vi.mock('../../store/themeStore', () => ({
  useThemeStore: () => ({
    theme: 'light',
    toggleTheme: vi.fn(),
  }),
}));

// Mock authStore to return an authenticated user by default for the layout
vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({
    user: {
      id: 'usr_owner_1',
      email: 'owner@example.com',
      firstName: 'Jean',
      lastName: 'Dupont',
      role: 'OWNER',
      status: 'ACTIVE',
    },
    logout: vi.fn(),
  }),
}));

describe('MainLayout Component', () => {
  it('renders children and navigation layout correctly', () => {
    const html = renderToStaticMarkup(
      <MainLayout activeTab="dashboard" onTabChange={() => {}}>
        <div id="test-child">Hello Workspace Content</div>
      </MainLayout>,
    );

    // Verify brand title is rendered
    expect(html).toContain('PatrimoineOS');

    // Verify active menu tab title is rendered in header
    expect(html).toContain('Tableau de Pilotage');

    // Verify sidebar links are rendered
    expect(html).toContain('Charte Graphique');
    expect(html).toContain('Biens immobiliers');

    // Verify workspace children are correctly rendered
    expect(html).toContain('Hello Workspace Content');

    // Verify footer text is rendered
    expect(html).toContain('Gestion des Biens © 2026');
  });
});
