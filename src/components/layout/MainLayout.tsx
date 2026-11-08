import React, { useState, useEffect } from 'react';
import { useThemeStore } from '../../store/themeStore';
import { useAuthStore } from '../../store/authStore';
import { UNREAD_CHANGED_EVENT, fetchUnreadCount } from '../../services/chatService';
import { ensureChatConnection, onChatMessage } from '../../services/chatSocket';
import { apiClient } from '../../services/apiClient';
import TwoFactorModal from '../auth/TwoFactorModal';
import RgpdModal from '../legal/RgpdModal';
import { openCookieSettings } from '../legal/CookieBanner';
import './MainLayout.css';

interface MainLayoutProps {
  activeTab:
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
  onTabChange: (
    tab:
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
      | 'contact',
  ) => void;
  children: React.ReactNode;
}

/** Pages publiques, indexables (le reste demande une connexion). */
const INDEXABLE_TABS: string[] = ['login', 'register', 'cgu', 'cgv', 'privacy', 'contact'];

export default function MainLayout({ activeTab, onTabChange, children }: MainLayoutProps) {
  const { theme, toggleTheme } = useThemeStore();
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [isTwoFactorModalOpen, setIsTwoFactorModalOpen] = useState(false);
  const [isRgpdModalOpen, setIsRgpdModalOpen] = useState(false);

  // Pastille « Messages » : conversations non lues, mise à jour en temps réel.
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

  // Close sidebar drawer when window resizing above mobile/tablet breakpoint
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close sidebar on option select (for mobile drawer)
  const handleNavClick = (
    tab:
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
      | 'verify-email',
  ) => {
    onTabChange(tab);
    setSidebarOpen(false);
  };

  const handleLogout = async () => {
    try {
      const { refreshToken } = useAuthStore.getState();
      await apiClient.post('/auth/logout', {
        refreshToken: refreshToken || undefined,
      });
    } catch {
      // Clear session locally even if network/backend request fails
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
        return 'Tableau de Pilotage';
      case 'properties':
        return 'Biens Immobiliers';
      case 'tenants':
        return 'Locataires & Baux';
      case 'rents':
        return 'Suivi des Loyers';
      case 'advisor':
        return 'Advisor & Rendements';
      case 'receipts':
        return 'Quittances & Documents';
      case 'incidents':
        return 'Incidents & Maintenance';
      case 'chat':
        return 'Messagerie Locative';
      case 'candidate':
        return user?.role === 'OWNER' || user?.role === 'ADMIN'
          ? 'Candidatures Reçues'
          : 'Dossier de Candidature';
      case 'design-system':
        return 'Charte Graphique & Design Tokens';
      case 'register':
        return 'Inscription';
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
        return 'Confidentialité & RGPD';
      case 'contact':
        return 'Contact & DPO';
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

  return (
    <div className="layout-container">
      {/* Premier élément au clavier : saute la navigation (WCAG 2.4.1). */}
      <a className="skip-link" href="#main-content">
        Aller au contenu principal
      </a>
      {/* Mobile Drawer Overlay */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'sidebar-overlay-active' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Navigation Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div>
          {/* Brand Header */}
          <div className="sidebar-brand">
            <div className="sidebar-logo">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--color-brand)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 21h18" />
                <path d="M3 7v1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1" />
                <path d="M19 21V11.5L12 3L5 11.5V21" />
              </svg>
            </div>
            <span className="sidebar-title">PatrimoineOS</span>
          </div>

          {/* Navigation Menu */}
          <div className="sidebar-content">
            <nav className="sidebar-menu" aria-label="Menu principal">
              <span className="sidebar-menu-title">Menu Principal</span>

              {user ? (
                <button
                  onClick={() => handleNavClick('dashboard')}
                  className={`sidebar-nav-item ${activeTab === 'dashboard' ? 'sidebar-nav-item-active' : ''}`}
                >
                  <div className="sidebar-nav-item-content">
                    <span className="sidebar-nav-item-icon">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3" y="3" width="7" height="9" rx="1" />
                        <rect x="14" y="3" width="7" height="5" rx="1" />
                        <rect x="14" y="12" width="7" height="9" rx="1" />
                        <rect x="3" y="16" width="7" height="5" rx="1" />
                      </svg>
                    </span>
                    <span>Tableau de Pilotage</span>
                  </div>
                </button>
              ) : (
                <>
                  <button
                    onClick={() => handleNavClick('login')}
                    className={`sidebar-nav-item ${activeTab === 'login' ? 'sidebar-nav-item-active' : ''}`}
                  >
                    <div className="sidebar-nav-item-content">
                      <span className="sidebar-nav-item-icon">
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                          <polyline points="10 17 15 12 10 7" />
                          <line x1="15" y1="12" x2="3" y2="12" />
                        </svg>
                      </span>
                      <span>Connexion</span>
                    </div>
                  </button>

                  <button
                    onClick={() => handleNavClick('register')}
                    className={`sidebar-nav-item ${activeTab === 'register' ? 'sidebar-nav-item-active' : ''}`}
                  >
                    <div className="sidebar-nav-item-content">
                      <span className="sidebar-nav-item-icon">
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                        </svg>
                      </span>
                      <span>Création de compte</span>
                    </div>
                  </button>
                </>
              )}

              <button
                onClick={() => handleNavClick('design-system')}
                className={`sidebar-nav-item ${activeTab === 'design-system' ? 'sidebar-nav-item-active' : ''}`}
              >
                <div className="sidebar-nav-item-content">
                  <span className="sidebar-nav-item-icon">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" />
                      <path d="M12 2V22" />
                      <path d="M12 12H22" />
                      <path d="M12 7H19" />
                      <path d="M12 17H19" />
                      <path d="M12 12C12 9.23858 9.76142 7 7 7C4.23858 7 2 9.23858 2 12C2 14.7614 4.23858 17 7 17C9.76142 17 12 14.7614 12 12Z" />
                    </svg>
                  </span>
                  <span>Charte Graphique</span>
                </div>
              </button>
            </nav>

            {/* Inactive demo items to make the sidebar look realistic and rich */}
            {user && (
              <nav
                className="sidebar-menu"
                style={{ marginTop: 'var(--spacing-md)' }}
                aria-label="Gestion locative"
              >
                <span className="sidebar-menu-title">Gestion Locative</span>

                {user.role === 'OWNER' || user.role === 'ADMIN' ? (
                  <button
                    onClick={() => handleNavClick('properties')}
                    className={`sidebar-nav-item ${activeTab === 'properties' ? 'sidebar-nav-item-active' : ''}`}
                  >
                    <div className="sidebar-nav-item-content">
                      <span className="sidebar-nav-item-icon">🏠</span>
                      <span>Biens immobiliers</span>
                    </div>
                  </button>
                ) : (
                  <div
                    className="sidebar-nav-item"
                    style={{ opacity: 0.5, cursor: 'not-allowed' }}
                    title="Bientôt disponible"
                  >
                    <div className="sidebar-nav-item-content">
                      <span className="sidebar-nav-item-icon">🏠</span>
                      <span>Biens immobiliers</span>
                    </div>
                    <span
                      className="sidebar-nav-item-badge"
                      style={{
                        backgroundColor: 'var(--color-info-bg)',
                        color: 'var(--color-info)',
                      }}
                    >
                      Soon
                    </span>
                  </div>
                )}

                <button
                  onClick={() => handleNavClick('tenants')}
                  className={`sidebar-nav-item ${activeTab === 'tenants' ? 'sidebar-nav-item-active' : ''}`}
                >
                  <div className="sidebar-nav-item-content">
                    <span className="sidebar-nav-item-icon">👥</span>
                    <span>Locataires & Baux</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNavClick('candidate')}
                  className={`sidebar-nav-item ${activeTab === 'candidate' ? 'sidebar-nav-item-active' : ''}`}
                >
                  <div className="sidebar-nav-item-content">
                    <span className="sidebar-nav-item-icon">📂</span>
                    <span>
                      {user.role === 'OWNER' || user.role === 'ADMIN'
                        ? 'Candidatures reçues'
                        : 'Mon dossier candidat'}
                    </span>
                  </div>
                </button>

                {(user.role === 'OWNER' || user.role === 'ADMIN') && (
                  <>
                    <button
                      onClick={() => handleNavClick('rents')}
                      className={`sidebar-nav-item ${activeTab === 'rents' ? 'sidebar-nav-item-active' : ''}`}
                    >
                      <div className="sidebar-nav-item-content">
                        <span className="sidebar-nav-item-icon">🪙</span>
                        <span>Suivi des loyers</span>
                      </div>
                    </button>
                    <button
                      onClick={() => handleNavClick('advisor')}
                      className={`sidebar-nav-item ${activeTab === 'advisor' ? 'sidebar-nav-item-active' : ''}`}
                    >
                      <div className="sidebar-nav-item-content">
                        <span className="sidebar-nav-item-icon">📊</span>
                        <span>Advisor & Rendements</span>
                      </div>
                    </button>
                  </>
                )}

                <button
                  onClick={() => handleNavClick('receipts')}
                  className={`sidebar-nav-item ${activeTab === 'receipts' ? 'sidebar-nav-item-active' : ''}`}
                >
                  <div className="sidebar-nav-item-content">
                    <span className="sidebar-nav-item-icon">📄</span>
                    <span>Quittances & Docs</span>
                  </div>
                </button>
                <button
                  onClick={() => handleNavClick('incidents')}
                  className={`sidebar-nav-item ${activeTab === 'incidents' ? 'sidebar-nav-item-active' : ''}`}
                >
                  <div className="sidebar-nav-item-content">
                    <span className="sidebar-nav-item-icon">🛠️</span>
                    <span>Incidents & Travaux</span>
                  </div>
                </button>
                <button
                  onClick={() => handleNavClick('chat')}
                  className={`sidebar-nav-item ${activeTab === 'chat' ? 'sidebar-nav-item-active' : ''}`}
                >
                  <div className="sidebar-nav-item-content">
                    <span className="sidebar-nav-item-icon">💬</span>
                    <span>Messagerie</span>
                  </div>
                  {unreadChatCount > 0 && (
                    <span
                      className="sidebar-nav-item-badge"
                      style={{
                        backgroundColor: 'var(--color-danger)',
                        color: 'var(--color-on-danger)',
                      }}
                    >
                      {unreadChatCount}
                    </span>
                  )}
                </button>
              </nav>
            )}
          </div>
        </div>

        {/* User profile footer */}
        {user && (
          <div className="sidebar-footer">
            <div className="user-profile">
              <div className="user-avatar">
                {user.firstName[0]}
                {user.lastName[0]}
              </div>
              <div className="user-info">
                <span className="user-name">
                  {user.firstName} {user.lastName}
                </span>
                <span className="user-role">
                  {user.role === 'OWNER'
                    ? 'Propriétaire'
                    : user.role === 'TENANT'
                      ? 'Locataire'
                      : 'Administrateur'}
                </span>
              </div>
              <button className="logout-button" title="Déconnexion" onClick={handleLogout}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Workspace Wrapper */}
      <div className="main-wrapper">
        {/* Header Bar */}
        <header className="header">
          <div className="header-left">
            {/* Hamburger mobile menu button */}
            <button
              className="hamburger-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle navigation menu"
            >
              {sidebarOpen ? (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              )}
            </button>
            <div className="header-title-container">
              <h1 className="header-title">{getPageTitle()}</h1>
            </div>
          </div>

          <div className="header-actions">
            {/* Notifications Button */}
            <button className="header-action-btn" title="Notifications">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="notification-badge" />
            </button>

            {user && (
              <>
                <button
                  onClick={() => setIsTwoFactorModalOpen(true)}
                  className="header-action-btn"
                  title={
                    user.twoFactorEnabled
                      ? '2FA Active (Google/Microsoft Authenticator)'
                      : 'Activer la protection 2FA'
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: user.twoFactorEnabled
                      ? 'var(--color-success-bg)'
                      : 'var(--color-bg-page)',
                    color: user.twoFactorEnabled
                      ? 'var(--color-success)'
                      : 'var(--color-text-secondary)',
                    border: `1px solid ${user.twoFactorEnabled ? 'var(--color-success)' : 'var(--color-border)'}`,
                    cursor: 'pointer',
                  }}
                >
                  <span>🛡️</span>
                  <span>{user.twoFactorEnabled ? '2FA Active' : 'Sécurité 2FA'}</span>
                </button>

                <button
                  onClick={() => setIsRgpdModalOpen(true)}
                  className="header-action-btn"
                  title="Gestion des données personnelles et droits RGPD"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--color-bg-page)',
                    color: 'var(--color-text-secondary)',
                    border: '1px solid var(--color-border)',
                    cursor: 'pointer',
                  }}
                >
                  <span>📁</span>
                  <span>Mes Données RGPD</span>
                </button>
              </>
            )}

            <div className="header-divider" />

            {/* Sleek Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="header-action-btn"
              title={theme === 'light' ? 'Activer le mode sombre' : 'Activer le mode clair'}
              style={{ fontSize: '18px' }}
            >
              {theme === 'light' ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.22" x2="5.64" y2="17.78" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              )}
            </button>
          </div>
        </header>

        {/* Content Area */}
        <main className="content-container" id="main-content" tabIndex={-1}>
          {children}
        </main>

        {/* Page Footer */}
        <footer
          style={{
            backgroundColor: 'var(--color-bg-card)',
            borderTop: '1px solid var(--color-border)',
            padding: 'var(--spacing-md) var(--spacing-xl)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: 'var(--font-size-xs)',
            color: 'var(--color-text-muted)',
            transition:
              'background-color var(--transition-normal), border-color var(--transition-normal)',
          }}
        >
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span>Gestion des Biens © 2026</span>
            <span>•</span>
            <button
              type="button"
              onClick={() => onTabChange('cgu')}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: 0,
                font: 'inherit',
              }}
            >
              CGU
            </button>
            <button
              type="button"
              onClick={() => onTabChange('cgv')}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: 0,
                font: 'inherit',
              }}
            >
              CGV
            </button>
            <button
              type="button"
              onClick={() => onTabChange('privacy')}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: 0,
                font: 'inherit',
              }}
            >
              Confidentialité & RGPD
            </button>
            <button
              type="button"
              onClick={() => onTabChange('contact')}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: 0,
                font: 'inherit',
              }}
            >
              Contact & DPO
            </button>
            <button
              type="button"
              onClick={openCookieSettings}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: 0,
                font: 'inherit',
              }}
            >
              Gestion des cookies
            </button>
          </div>
          <span>Conforme CNIL • RGPD 2026</span>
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
