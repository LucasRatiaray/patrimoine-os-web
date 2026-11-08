import React, { useState, useEffect, useRef } from 'react';
import { useThemeStore } from '../../store/themeStore';
import { useAuthStore } from '../../store/authStore';
import { UNREAD_CHANGED_EVENT, fetchUnreadCount } from '../../services/chatService';
import { ensureChatConnection, onChatMessage } from '../../services/chatSocket';
import { apiClient } from '../../services/apiClient';
import type { User } from '../../types/api';
import TwoFactorModal from '../auth/TwoFactorModal';
import RgpdModal from '../legal/RgpdModal';
import { openCookieSettings } from '../legal/CookieBanner';
import { Icon, type IconName } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import './MainLayout.css';

export type LayoutTab =
  | 'home'
  | 'dashboard'
  | 'properties'
  | 'tenants'
  | 'rents'
  | 'advisor'
  | 'receipts'
  | 'incidents'
  | 'chat'
  | 'candidate'
  | 'design-system'
  | 'register'
  | 'register-success'
  | 'login'
  | 'forgot-password'
  | 'verify-email'
  | 'reset-password'
  | 'magic-link'
  | 'delete-account'
  | 'oauth-callback'
  | 'cgu'
  | 'cgv'
  | 'privacy'
  | 'contact';

interface MainLayoutProps {
  activeTab: LayoutTab;
  onTabChange: (tab: LayoutTab) => void;
  children: React.ReactNode;
}

interface NavEntry {
  tab: LayoutTab;
  label: string;
  icon: IconName;
  /** Pastille (ex. messages non lus) et sa formulation pour les lecteurs d'écran. */
  count?: number;
  countLabel?: string;
}

interface NavGroup {
  label?: string;
  entries: NavEntry[];
}

/** Pages publiques, indexables (le reste demande une connexion). */
const INDEXABLE_TABS: string[] = ['login', 'register', 'cgu', 'cgv', 'privacy', 'contact'];

const isOwnerSide = (user: User) => user.role === 'OWNER' || user.role === 'ADMIN';

/** Menu selon le rôle : seules les pages réellement disponibles y figurent. */
function navigationFor(user: User | null, unreadChat: number): NavGroup[] {
  const chat: NavEntry = {
    tab: 'chat',
    label: 'Messagerie',
    icon: 'chat',
    count: unreadChat,
    countLabel: `${unreadChat} conversation${unreadChat > 1 ? 's' : ''} non lue${unreadChat > 1 ? 's' : ''}`,
  };
  const resources: NavGroup = {
    label: 'Ressources',
    entries: [{ tab: 'design-system', label: 'Charte graphique', icon: 'palette' }],
  };

  if (!user) {
    return [
      {
        label: 'Compte',
        entries: [
          { tab: 'login', label: 'Connexion', icon: 'login' },
          { tab: 'register', label: 'Créer un compte', icon: 'userPlus' },
        ],
      },
      resources,
    ];
  }

  if (isOwnerSide(user)) {
    return [
      { entries: [{ tab: 'dashboard', label: 'Tableau de bord', icon: 'home' }] },
      {
        label: 'Gestion',
        entries: [
          { tab: 'properties', label: 'Biens', icon: 'building' },
          { tab: 'tenants', label: 'Locataires et baux', icon: 'users' },
          { tab: 'rents', label: 'Loyers', icon: 'euro' },
          { tab: 'candidate', label: 'Candidatures', icon: 'inbox' },
          { tab: 'incidents', label: 'Incidents et travaux', icon: 'wrench' },
        ],
      },
      {
        label: 'Pilotage',
        entries: [{ tab: 'advisor', label: 'Conseiller et rendements', icon: 'chart' }],
      },
      {
        label: 'Échanges',
        entries: [chat, { tab: 'receipts', label: 'Quittances et documents', icon: 'doc' }],
      },
      resources,
    ];
  }

  return [
    { entries: [{ tab: 'dashboard', label: 'Tableau de bord', icon: 'home' }] },
    {
      label: 'Mon logement',
      entries: [
        { tab: 'receipts', label: 'Quittances et documents', icon: 'doc' },
        { tab: 'incidents', label: 'Incidents', icon: 'wrench' },
        chat,
      ],
    },
    {
      label: 'Démarches',
      entries: [{ tab: 'candidate', label: 'Mon dossier candidat', icon: 'inbox' }],
    },
    resources,
  ];
}

const ROLE_LABEL: Record<string, string> = {
  OWNER: 'Propriétaire',
  TENANT: 'Locataire',
  ADMIN: 'Administrateur',
};

export default function MainLayout({ activeTab, onTabChange, children }: MainLayoutProps) {
  const { theme, toggleTheme } = useThemeStore();
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [isTwoFactorModalOpen, setIsTwoFactorModalOpen] = useState(false);
  const [isRgpdModalOpen, setIsRgpdModalOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userMenuButtonRef = useRef<HTMLButtonElement>(null);

  // Pastille « Messagerie » : conversations non lues, mise à jour en temps réel.
  useEffect(() => {
    if (!user || (user.role !== 'OWNER' && user.role !== 'TENANT')) {
      setUnreadChatCount(0);
      return;
    }
    let cancelled = false;
    const refresh = () => {
      fetchUnreadCount()
        .then((count) => !cancelled && setUnreadChatCount(count.conversations))
        .catch(() => undefined);
    };
    refresh();
    void ensureChatConnection();
    const unsubscribe = onChatMessage((message) => {
      if (message.senderId !== user.id) refresh();
    });
    window.addEventListener(UNREAD_CHANGED_EVENT, refresh);
    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener(UNREAD_CHANGED_EVENT, refresh);
    };
  }, [user, activeTab]);

  // Le tiroir mobile se referme quand la fenêtre repasse en largeur bureau.
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024) setSidebarOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Tiroir ouvert : le focus entre dans le menu ; Échap le referme et rend le focus.
  useEffect(() => {
    if (!sidebarOpen) return;
    sidebarRef.current?.querySelector<HTMLElement>('button, a')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  // Menu du compte : se ferme au clic extérieur et sur Échap.
  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (
        !userMenuRef.current?.contains(e.target as Node) &&
        !userMenuButtonRef.current?.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        userMenuButtonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [userMenuOpen]);

  const handleNavClick = (tab: LayoutTab) => {
    onTabChange(tab);
    setSidebarOpen(false);
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    try {
      const { refreshToken } = useAuthStore.getState();
      await apiClient.post('/auth/logout', {
        refreshToken: refreshToken || undefined,
      });
    } catch {
      // La session est effacée localement même si l'API ne répond pas.
    }
    logout();
    onTabChange('login');
    if (window.location.pathname !== '/login') {
      window.history.pushState(null, '', '/login');
    }
  };

  const getPageTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Tableau de bord';
      case 'properties':
        return 'Biens';
      case 'tenants':
        return 'Locataires et baux';
      case 'rents':
        return 'Loyers';
      case 'advisor':
        return 'Conseiller et rendements';
      case 'receipts':
        return 'Quittances et documents';
      case 'incidents':
        return user?.role === 'TENANT' ? 'Incidents' : 'Incidents et travaux';
      case 'chat':
        return 'Messagerie';
      case 'candidate':
        return user && isOwnerSide(user) ? 'Candidatures' : 'Mon dossier de candidature';
      case 'design-system':
        return 'Charte graphique';
      case 'register':
        return 'Créer un compte';
      case 'login':
        return 'Connexion';
      case 'forgot-password':
        return 'Mot de passe oublié';
      case 'reset-password':
        return 'Nouveau mot de passe';
      case 'verify-email':
        return 'Vérification de l’e-mail';
      case 'magic-link':
        return 'Connexion par lien magique';
      case 'register-success':
        return 'Inscription envoyée';
      case 'cgu':
        return 'Conditions générales d’utilisation';
      case 'cgv':
        return 'Conditions générales de vente';
      case 'privacy':
        return 'Confidentialité et RGPD';
      case 'contact':
        return 'Contact et DPO';
      case 'oauth-callback':
        return 'Connexion avec Google';
      case 'delete-account':
        return 'Suppression du compte';
      default:
        return 'PatrimoineOS';
    }
  };

  // Titre d'onglet par page, et pages privées hors des moteurs de recherche.
  const pageTitle = getPageTitle();
  useEffect(() => {
    document.title = pageTitle === 'PatrimoineOS' ? 'PatrimoineOS' : `${pageTitle} — PatrimoineOS`;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = INDEXABLE_TABS.includes(activeTab) ? 'index, follow' : 'noindex, nofollow';
  }, [pageTitle, activeTab]);

  const groups = navigationFor(user, unreadChatCount);
  const homeTab: LayoutTab = user ? 'dashboard' : 'login';

  return (
    <div className="layout-container">
      {/* Premier élément au clavier : saute la navigation (WCAG 2.4.1). */}
      <a className="skip-link" href="#main-content">
        Aller au contenu principal
      </a>

      <div
        className={`sidebar-overlay ${sidebarOpen ? 'sidebar-overlay-active' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside
        id="app-sidebar"
        ref={sidebarRef}
        className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}
        aria-label="Menu de l’application"
      >
        <button
          type="button"
          className="sidebar-brand"
          onClick={() => handleNavClick(homeTab)}
          aria-label={user ? 'PatrimoineOS, tableau de bord' : 'PatrimoineOS, connexion'}
        >
          <Logo />
        </button>

        <nav className="sidebar-nav" aria-label="Navigation principale">
          {groups.map((group, index) => (
            <div className="sidebar-group" key={group.label ?? `group-${index}`}>
              {group.label && (
                <h2 className="sidebar-group-title" id={`nav-group-${index}`}>
                  {group.label}
                </h2>
              )}
              <ul
                className="sidebar-list"
                aria-labelledby={group.label ? `nav-group-${index}` : undefined}
              >
                {group.entries.map((entry) => {
                  const active = activeTab === entry.tab;
                  return (
                    <li key={entry.tab}>
                      <button
                        type="button"
                        onClick={() => handleNavClick(entry.tab)}
                        className={`sidebar-nav-item ${active ? 'sidebar-nav-item-active' : ''}`}
                        aria-current={active ? 'page' : undefined}
                      >
                        <Icon name={entry.icon} size={19} className="sidebar-nav-icon" />
                        <span className="sidebar-nav-label">{entry.label}</span>
                        {entry.count !== undefined && entry.count > 0 && (
                          <span className="sidebar-nav-count">
                            <span aria-hidden="true">{entry.count}</span>
                            <span className="sr-only">, {entry.countLabel}</span>
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {user && (
          <div className="sidebar-footer">
            {userMenuOpen && (
              <div
                className="user-menu"
                id="user-menu"
                ref={userMenuRef}
                role="group"
                aria-label="Compte"
              >
                <button
                  type="button"
                  className="user-menu-item"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setIsTwoFactorModalOpen(true);
                  }}
                >
                  <Icon name="shield" />
                  <span className="user-menu-text">
                    <span>Double authentification</span>
                    <span className={`user-menu-status ${user.twoFactorEnabled ? 'is-on' : ''}`}>
                      {user.twoFactorEnabled ? 'Activée' : 'Désactivée'}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="user-menu-item"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setIsRgpdModalOpen(true);
                  }}
                >
                  <Icon name="folder" />
                  <span>Mes données personnelles</span>
                </button>
                <button
                  type="button"
                  className="user-menu-item"
                  onClick={() => {
                    setUserMenuOpen(false);
                    openCookieSettings();
                  }}
                >
                  <Icon name="cookie" />
                  <span>Gestion des cookies</span>
                </button>
                <div className="user-menu-separator" role="presentation" />
                <button
                  type="button"
                  className="user-menu-item user-menu-item-danger"
                  onClick={() => void handleLogout()}
                >
                  <Icon name="logout" />
                  <span>Se déconnecter</span>
                </button>
              </div>
            )}
            <button
              type="button"
              ref={userMenuButtonRef}
              className="user-chip"
              aria-expanded={userMenuOpen}
              aria-controls="user-menu"
              onClick={() => setUserMenuOpen((open) => !open)}
            >
              <span className="user-avatar" aria-hidden="true">
                {user.firstName[0]}
                {user.lastName[0]}
              </span>
              <span className="user-info">
                <span className="user-name">
                  {user.firstName} {user.lastName}
                </span>
                <span className="user-role">{ROLE_LABEL[user.role] ?? user.role}</span>
              </span>
              <span className="sr-only">, ouvrir le menu du compte</span>
              <Icon name="chevronDown" className="user-chip-chevron" />
            </button>
          </div>
        )}
      </aside>

      <div className="main-wrapper">
        <header className="header">
          <div className="header-left">
            <button
              type="button"
              ref={menuButtonRef}
              className="icon-button hamburger-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-expanded={sidebarOpen}
              aria-controls="app-sidebar"
            >
              <Icon name={sidebarOpen ? 'close' : 'menu'} size={20} />
              <span className="sr-only">{sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}</span>
            </button>
            <h1 className="header-title">{pageTitle}</h1>
          </div>

          <div className="header-actions">
            <button type="button" onClick={toggleTheme} className="icon-button">
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={20} />
              <span className="sr-only">
                {theme === 'light' ? 'Passer au thème sombre' : 'Passer au thème clair'}
              </span>
            </button>
          </div>
        </header>

        <main className="content-container" id="main-content" tabIndex={-1}>
          {children}
        </main>

        <footer className="app-footer">
          <nav aria-label="Informations légales">
            <ul className="app-footer-links">
              <li>
                <button type="button" onClick={() => onTabChange('cgu')}>
                  CGU
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onTabChange('cgv')}>
                  CGV
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onTabChange('privacy')}>
                  Confidentialité et RGPD
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onTabChange('contact')}>
                  Contact et DPO
                </button>
              </li>
              <li>
                <button type="button" onClick={openCookieSettings}>
                  Gestion des cookies
                </button>
              </li>
            </ul>
          </nav>
          <span>© 2026 PatrimoineOS</span>
        </footer>
      </div>

      {user && (
        <>
          <TwoFactorModal
            isOpen={isTwoFactorModalOpen}
            onClose={() => setIsTwoFactorModalOpen(false)}
            user={user}
            onStatusChange={(enabled) => {
              const current = useAuthStore.getState().user;
              if (current) {
                useAuthStore.getState().setUser({
                  ...current,
                  twoFactorEnabled: enabled,
                });
              }
            }}
          />
          <RgpdModal
            isOpen={isRgpdModalOpen}
            onClose={() => setIsRgpdModalOpen(false)}
            user={user}
          />
        </>
      )}
    </div>
  );
}
