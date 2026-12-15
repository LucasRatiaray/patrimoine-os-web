import type { ReactNode } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { openCookieSettings } from '../legal/CookieBanner';
import type { LegalTab } from '../legal/LegalPages';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import { type LayoutTab, usePageMeta } from './pageMeta';
import './PublicLayout.css';

interface PublicLayoutProps {
  /** « auth » : formulaire à côté d'un panneau de marque. « document » : page de lecture. */
  variant: 'auth' | 'document';
  activeTab: LayoutTab;
  /** Accueil public (sans session) ou tableau de bord (connecté). */
  onHome: () => void;
  onOpenLegal: (tab: LegalTab) => void;
  children: ReactNode;
}

const BENEFITS = [
  'Loyers, quittances et relances suivis chaque mois',
  'Baux, documents et incidents réunis par bien',
  'Double authentification et RGPD intégrés',
];

function LegalLinks({ onOpenLegal }: { onOpenLegal: (tab: LegalTab) => void }) {
  return (
    <nav aria-label="Informations légales">
      <ul className="public-legal">
        <li>
          <button type="button" onClick={() => onOpenLegal('mentions-legales')}>
            Mentions légales
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onOpenLegal('cgu')}>
            CGU
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onOpenLegal('privacy')}>
            Confidentialité
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onOpenLegal('contact')}>
            Contact
          </button>
        </li>
        <li>
          <button type="button" onClick={openCookieSettings}>
            Cookies
          </button>
        </li>
      </ul>
    </nav>
  );
}

/** Mise en page des pages hors application : connexion, inscription, pages légales. */
export default function PublicLayout({
  variant,
  activeTab,
  onHome,
  onOpenLegal,
  children,
}: PublicLayoutProps) {
  const { user } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  usePageMeta(activeTab, user);

  const homeLabel = user ? 'Retour au tableau de bord' : 'Retour à l’accueil';
  const themeButton = (
    <button type="button" className="public-icon-btn" onClick={toggleTheme}>
      <Icon name={theme === 'light' ? 'moon' : 'sun'} size={20} />
      <span className="sr-only">
        {theme === 'light' ? 'Passer au thème sombre' : 'Passer au thème clair'}
      </span>
    </button>
  );
  const homeButton = (
    <button type="button" className="public-back" onClick={onHome}>
      <Icon name="arrowRight" size={16} className="public-back-icon" />
      {homeLabel}
    </button>
  );

  if (variant === 'document') {
    return (
      <div className="public-document">
        <a className="skip-link" href="#public-main">
          Aller au contenu principal
        </a>
        <header className="public-document-header">
          <div className="public-document-bar">
            <button
              type="button"
              className="public-logo-btn"
              onClick={onHome}
              aria-label={user ? 'PatrimoineOS, tableau de bord' : 'PatrimoineOS, accueil'}
            >
              <Logo />
            </button>
            <div className="public-actions">
              {homeButton}
              {themeButton}
            </div>
          </div>
        </header>
        <main id="public-main" tabIndex={-1} className="public-document-main">
          {children}
        </main>
        <footer className="public-document-footer">
          <LegalLinks onOpenLegal={onOpenLegal} />
          <span>© 2026 PatrimoineOS</span>
        </footer>
      </div>
    );
  }

  return (
    <div className="public-auth">
      <a className="skip-link" href="#public-main">
        Aller au contenu principal
      </a>
      <aside className="public-aside" aria-label="PatrimoineOS en bref">
        <button
          type="button"
          className="public-logo-btn public-logo-on-dark"
          onClick={onHome}
          aria-label={user ? 'PatrimoineOS, tableau de bord' : 'PatrimoineOS, accueil'}
        >
          <Logo />
        </button>
        <div className="public-aside-body">
          <p className="public-aside-title">
            La gestion locative claire, pour les propriétaires et leurs locataires.
          </p>
          <ul className="public-aside-list">
            {BENEFITS.map((benefit) => (
              <li key={benefit}>
                <Icon name="check" size={20} />
                {benefit}
              </li>
            ))}
          </ul>
        </div>
        <p className="public-aside-note">
          L’espace locataire est gratuit. Vos données restent exportables à tout moment.
        </p>
      </aside>

      <div className="public-panel">
        <header className="public-panel-bar">
          <button
            type="button"
            className="public-logo-btn public-logo-compact"
            onClick={onHome}
            aria-label={user ? 'PatrimoineOS, tableau de bord' : 'PatrimoineOS, accueil'}
          >
            <Logo />
          </button>
          <div className="public-actions">
            {homeButton}
            {themeButton}
          </div>
        </header>
        <main id="public-main" tabIndex={-1} className="public-panel-main">
          {children}
        </main>
        <footer className="public-panel-footer">
          <LegalLinks onOpenLegal={onOpenLegal} />
          <span>© 2026 PatrimoineOS</span>
        </footer>
      </div>
    </div>
  );
}
