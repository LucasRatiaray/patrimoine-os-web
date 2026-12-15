import { useEffect } from 'react';
import type { User } from '../../types/api';

export type LayoutTab =
  | 'home'
  | 'dashboard'
  | 'properties'
  | 'tenants'
  | 'rents'
  | 'advisor'
  | 'users'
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
  | 'mentions-legales'
  | 'cgu'
  | 'cgv'
  | 'privacy'
  | 'contact';

/** Pages publiques, indexables (le reste demande une connexion). */
const INDEXABLE_TABS: LayoutTab[] = [
  'home',
  'login',
  'register',
  'mentions-legales',
  'cgu',
  'cgv',
  'privacy',
  'contact',
];

export const isOwnerSide = (user: User) => user.role === 'OWNER' || user.role === 'ADMIN';
export const isAdmin = (user: User) => user.role === 'ADMIN';

/** Titre affiché de chaque page (en-tête et onglet du navigateur). */
export function pageTitleFor(tab: LayoutTab, user: User | null): string {
  switch (tab) {
    case 'dashboard':
      return 'Tableau de bord';
    case 'properties':
      return 'Biens';
    case 'tenants':
      return 'Locataires et baux';
    case 'rents':
      return 'Loyers';
    case 'users':
      return 'Comptes';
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
    case 'mentions-legales':
      return 'Mentions légales';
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
}

/** Titre d'onglet par page, et pages privées hors des moteurs de recherche. */
export function usePageMeta(tab: LayoutTab, user: User | null): string {
  const title = pageTitleFor(tab, user);
  useEffect(() => {
    if (tab === 'home') return; // la page d'accueil gère son propre titre
    document.title = title === 'PatrimoineOS' ? 'PatrimoineOS' : `${title} — PatrimoineOS`;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = INDEXABLE_TABS.includes(tab) ? 'index, follow' : 'noindex, nofollow';
  }, [title, tab]);
  return title;
}
