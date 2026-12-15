import { useEffect, useState } from 'react';
import { useThemeStore } from '../../store/themeStore';
import { openCookieSettings } from '../legal/CookieBanner';
import type { LegalTab } from '../legal/LegalPages';
import { Icon, type IconName } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import './HomePage.css';

interface HomePageProps {
  onLogin: () => void;
  /** Inscription, avec le type de compte présélectionné. */
  onRegister: (role: 'owner' | 'tenant') => void;
  onOpenLegal: (page: LegalTab) => void;
}

const FACTS: { icon: IconName; text: string }[] = [
  { icon: 'doc', text: 'Quittance PDF dès l’encaissement' },
  { icon: 'send', text: 'Relance des retards en un clic' },
  { icon: 'shield', text: 'Export et suppression RGPD' },
  { icon: 'bell', text: 'Application mobile pour les locataires' },
];

const STEPS = [
  {
    title: 'Ajoutez vos biens',
    text: 'Adresse, loyer, charges, photos et documents : comptez cinq minutes par logement.',
  },
  {
    title: 'Créez les baux',
    text: 'Votre locataire reçoit une invitation ; l’échéancier des loyers se génère à partir de la date d’entrée.',
  },
  {
    title: 'Suivez chaque mois',
    text: 'Pointez les paiements, envoyez les quittances et relancez les retards depuis le tableau de bord.',
  },
];

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'wrench',
    title: 'Incidents et travaux',
    text: 'Le locataire signale avec photos ; vous suivez jusqu’à la résolution, comparatifs avant/après compris.',
  },
  {
    icon: 'inbox',
    title: 'Candidatures',
    text: 'Annonce publiée, dossiers complets reçus, locataire choisi et bail créé à la suite.',
  },
  {
    icon: 'chat',
    title: 'Messagerie',
    text: 'Une conversation par bail, en temps réel, avec notification sur mobile.',
  },
  {
    icon: 'lock',
    title: 'Coffre-fort',
    text: 'Diagnostics, baux, factures : rangés par bien et téléchargeables à tout moment.',
  },
];

const PLANS = [
  {
    id: 'decouverte',
    name: 'Découverte',
    desc: 'Pour essayer avec un premier logement.',
    price: '0 €',
    items: ['1 bien', 'Loyers et quittances', 'Espace locataire inclus'],
    featured: false,
  },
  {
    id: 'proprietaire',
    name: 'Propriétaire',
    desc: 'Pour les bailleurs qui gèrent plusieurs logements.',
    price: '9 €',
    items: [
      'Jusqu’à 10 biens',
      'Candidatures et annonces',
      'Coffre-fort et comparatifs travaux',
      'Relances des retards',
    ],
    featured: true,
  },
  {
    id: 'patrimoine',
    name: 'Patrimoine',
    desc: 'Pour les SCI et les patrimoines importants.',
    price: '29 €',
    items: ['Biens illimités', 'Conseiller de rendement', 'Toutes les fonctionnalités'],
    featured: false,
  },
];

const TRUST: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'lock',
    title: 'Double authentification',
    text: 'Un code à usage unique en plus du mot de passe, ou un lien de connexion par e-mail.',
  },
  {
    icon: 'shield',
    title: 'RGPD intégré',
    text: 'Export complet de vos données et suppression du compte depuis l’application.',
  },
  {
    icon: 'doc',
    title: 'Justificatifs purgés',
    text: 'Les pièces des candidatures refusées sont effacées automatiquement.',
  },
  {
    icon: 'camera',
    title: 'Fichiers vérifiés',
    text: 'Chaque photo ou document est contrôlé sur son contenu avant d’être stocké.',
  },
];

const FAQ = [
  {
    q: 'Mon locataire doit-il payer pour utiliser PatrimoineOS ?',
    a: 'Non. L’espace locataire est gratuit : il y retrouve ses quittances, ses échanges avec vous et le suivi de ses demandes.',
  },
  {
    q: 'Les quittances sont-elles conformes ?',
    a: 'Elles reprennent le loyer, les charges, la période et l’identité des parties, et sont créées dès que vous enregistrez le paiement.',
  },
  {
    q: 'Puis-je reprendre mes biens et baux existants ?',
    a: 'Oui : créez vos biens puis vos baux, l’échéancier des loyers se génère à partir de la date d’entrée.',
  },
  {
    q: 'Comment récupérer ou supprimer mes données ?',
    a: 'Depuis « Mes données personnelles », téléchargez un export complet ou supprimez votre compte et vos fichiers.',
  },
  {
    q: 'Y a-t-il une application mobile ?',
    a: 'Oui, pour les locataires et les candidats : quittances, incidents, messagerie, dossier de candidature et notifications. Elle n’est pas encore disponible sur les stores. Les propriétaires utilisent le site, adapté au téléphone.',
  },
];

const NAV = [
  { href: '#comment', label: 'Comment ça marche' },
  { href: '#fonctionnalites', label: 'Fonctionnalités' },
  { href: '#tarifs', label: 'Tarifs' },
  { href: '#faq', label: 'FAQ' },
];

/** Aperçu décoratif du tableau de bord (décrit pour les lecteurs d'écran). */
function ProductPreview() {
  const bars = [87, 89, 89, 80, 89, 89, 71, 71, 89, 89, 80];
  return (
    <figure className="home-preview">
      <div className="home-window" aria-hidden="true">
        <div className="home-window-bar">
          <i />
          <i />
          <i />
          <span>Tableau de bord</span>
        </div>
        <div className="home-window-body">
          <div className="home-window-side">
            <b className="on" />
            <b />
            <b />
            <b style={{ width: '70%' }} />
            <b />
            <b style={{ width: '60%' }} />
          </div>
          <div className="home-window-main">
            <div className="home-window-kpis">
              <div>
                <small>Encaissé</small>
                <strong className="num">6 420 €</strong>
              </div>
              <div>
                <small>Occupation</small>
                <strong className="num">83 %</strong>
              </div>
              <div>
                <small>Impayés</small>
                <strong className="num">730 €</strong>
              </div>
            </div>
            <div className="home-window-chart">
              {bars.map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
            {[
              ['LM', 'Léa Martin', 'T2 Croix-Rousse', 'ok', 'Payé'],
              ['KD', 'Karim Diallo', 'Studio Gerland', 'bad', 'En retard'],
              ['SB', 'Sophie Bernard', 'Maison Écully', 'warn', 'Le 10'],
            ].map(([initials, name, place, tone, status]) => (
              <div className="home-window-row" key={name}>
                <span className="home-avatar">{initials}</span>
                <span className="home-window-who">
                  <strong>{name}</strong> · {place}
                </span>
                <span className={`home-badge home-badge-${tone}`}>
                  <Icon
                    name={tone === 'ok' ? 'check' : tone === 'bad' ? 'alert' : 'clock'}
                    size={12}
                  />
                  {status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="sr-only">
        Aperçu du tableau de bord : loyers encaissés, taux d’occupation, impayés et état du loyer de
        chaque locataire.
      </figcaption>
    </figure>
  );
}

export default function HomePage({ onLogin, onRegister, onOpenLegal }: HomePageProps) {
  const { theme, toggleTheme } = useThemeStore();
  const [menuOpen, setMenuOpen] = useState(false);

  // Page publique principale : titre et indexation.
  useEffect(() => {
    document.title = 'PatrimoineOS — Gestion locative pour propriétaires et locataires';
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'index, follow';
  }, []);

  // Lien direct vers une section (/#tarifs) : elle n'existait pas encore quand le
  // navigateur a cherché l'ancre.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div className="home">
      <a className="skip-link" href="#home-main">
        Aller au contenu principal
      </a>

      <header className="home-header">
        <div className="home-wrap home-header-inner">
          <a className="home-logo-link" href="/" aria-label="PatrimoineOS, accueil">
            <Logo />
          </a>
          <nav
            id="home-nav"
            className={`home-nav ${menuOpen ? 'is-open' : ''}`}
            aria-label="Navigation principale"
          >
            <ul>
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} onClick={() => setMenuOpen(false)}>
                    {item.label}
                  </a>
                </li>
              ))}
              <li className="home-nav-compact">
                <button type="button" onClick={onLogin}>
                  Se connecter
                </button>
              </li>
              <li className="home-nav-compact">
                <button
                  type="button"
                  className="home-btn home-btn-primary"
                  onClick={() => onRegister('owner')}
                >
                  Essayer gratuitement
                </button>
              </li>
            </ul>
          </nav>
          <div className="home-header-actions">
            <button type="button" className="home-icon-btn" onClick={toggleTheme}>
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={20} />
              <span className="sr-only">
                {theme === 'light' ? 'Passer au thème sombre' : 'Passer au thème clair'}
              </span>
            </button>
            <button
              type="button"
              className="home-btn home-btn-ghost home-hide-sm"
              onClick={onLogin}
            >
              Se connecter
            </button>
            <button
              type="button"
              className="home-btn home-btn-primary home-hide-sm"
              onClick={() => onRegister('owner')}
            >
              Essayer gratuitement
            </button>
            <button
              type="button"
              className="home-icon-btn home-menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="home-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name={menuOpen ? 'close' : 'menu'} size={20} />
              <span className="sr-only">Menu</span>
            </button>
          </div>
        </div>
      </header>

      <main id="home-main" tabIndex={-1}>
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-wrap home-hero-grid">
            <div>
              <p className="home-eyebrow">Gestion locative pour propriétaires particuliers</p>
              <h1 id="home-title">
                Vos loyers, vos baux et vos locataires, <em>au même endroit.</em>
              </h1>
              <p className="home-lead">
                PatrimoineOS suit vos encaissements, prépare vos quittances et vous montre chaque
                jour ce qui demande votre attention.
              </p>
              <div className="home-ctas">
                <button
                  type="button"
                  className="home-btn home-btn-primary home-btn-lg"
                  onClick={() => onRegister('owner')}
                >
                  Créer mon espace propriétaire <Icon name="arrowRight" size={18} />
                </button>
                <button
                  type="button"
                  className="home-btn home-btn-secondary home-btn-lg"
                  onClick={() => onRegister('tenant')}
                >
                  Je suis locataire
                </button>
              </div>
              <p className="home-note">
                Gratuit pour un logement · Sans carte bancaire · Espace locataire toujours gratuit
              </p>
            </div>
            <ProductPreview />
          </div>
        </section>

        <div className="home-facts">
          <ul className="home-wrap">
            {FACTS.map((fact) => (
              <li key={fact.text}>
                <Icon name={fact.icon} size={20} />
                {fact.text}
              </li>
            ))}
          </ul>
        </div>

        <section className="home-block" id="comment" aria-labelledby="comment-title">
          <div className="home-wrap">
            <div className="home-section-head">
              <p className="home-eyebrow">Comment ça marche</p>
              <h2 id="comment-title">Prêt en trois étapes, sans formation.</h2>
              <p>
                Vous saisissez une fois vos biens et vos baux ; le reste se calcule chaque mois.
              </p>
            </div>
            <ol className="home-steps">
              {STEPS.map((step) => (
                <li className="home-card home-step" key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          className="home-block home-block-tight"
          id="fonctionnalites"
          aria-labelledby="features-title"
        >
          <div className="home-wrap">
            <div className="home-section-head">
              <p className="home-eyebrow">Fonctionnalités</p>
              <h2 id="features-title">
                Tout ce qu’un bailleur fait chaque mois, en moins de temps.
              </h2>
            </div>
            <div className="home-bento">
              <article className="home-card home-feature home-feature-wide">
                <span className="home-icon-tile">
                  <Icon name="euro" size={22} />
                </span>
                <h3>Loyers et quittances, sans tableur</h3>
                <p>
                  Chaque échéance est suivie : payée, à venir ou en retard. Une quittance est créée
                  dès que vous pointez le paiement, et votre locataire la retrouve dans son espace.
                </p>
                <div className="home-feature-visual" aria-hidden="true">
                  <div>
                    <span>
                      <strong>Léa Martin</strong> · novembre
                    </span>
                    <span className="home-badge home-badge-ok">
                      <Icon name="check" size={12} />
                      Quittance envoyée
                    </span>
                  </div>
                  <div>
                    <span>
                      <strong>Karim Diallo</strong> · novembre
                    </span>
                    <span className="home-badge home-badge-bad">
                      <Icon name="alert" size={12} />
                      Relance prête
                    </span>
                  </div>
                </div>
              </article>
              {FEATURES.map((feature) => (
                <article className="home-card home-feature" key={feature.title}>
                  <span className="home-icon-tile">
                    <Icon name={feature.icon} size={22} />
                  </span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-block home-block-tight" aria-label="Propriétaires et locataires">
          <div className="home-wrap home-audiences">
            <article className="home-card home-audience">
              <p className="home-eyebrow">Propriétaires</p>
              <h2>Pilotez votre patrimoine sereinement.</h2>
              <p>
                Un studio ou dix appartements : vous gardez la main sur chaque euro et chaque
                document.
              </p>
              <ul className="home-checks">
                <li>
                  <Icon name="check" size={20} />
                  Tableau de bord des encaissements et de l’occupation
                </li>
                <li>
                  <Icon name="check" size={20} />
                  Coffre-fort de documents par bien
                </li>
                <li>
                  <Icon name="check" size={20} />
                  Conseiller de rendement et alertes
                </li>
              </ul>
              <button
                type="button"
                className="home-btn home-btn-primary"
                onClick={() => onRegister('owner')}
              >
                Créer mon espace propriétaire
              </button>
            </article>
            <article className="home-card home-audience home-audience-contrast">
              <p className="home-eyebrow">Locataires</p>
              <h2>Un espace simple, gratuit, toujours à jour.</h2>
              <p>Quittances, demandes et échanges avec votre propriétaire, au même endroit.</p>
              <ul className="home-checks">
                <li>
                  <Icon name="check" size={20} />
                  Quittances téléchargeables à tout moment
                </li>
                <li>
                  <Icon name="check" size={20} />
                  Signalement d’incident avec photos et suivi
                </li>
                <li>
                  <Icon name="check" size={20} />
                  Dossier de candidature déposé en ligne
                </li>
              </ul>
              <button
                type="button"
                className="home-btn home-btn-primary"
                onClick={() => onRegister('tenant')}
              >
                Créer mon espace locataire
              </button>
            </article>
          </div>
        </section>

        <section
          className="home-block home-pricing-section"
          id="tarifs"
          aria-labelledby="pricing-title"
        >
          <div className="home-wrap">
            <div className="home-section-head home-center">
              <p className="home-eyebrow">Tarifs</p>
              <h2 id="pricing-title">Gratuit pour commencer, simple ensuite.</h2>
              <p>Sans engagement. L’espace locataire est toujours gratuit.</p>
            </div>
            <div className="home-pricing">
              {PLANS.map((plan) => (
                <article
                  key={plan.id}
                  className={`home-card home-plan ${plan.featured ? 'is-featured' : ''}`}
                  aria-labelledby={`plan-${plan.id}`}
                >
                  {plan.featured && <span className="home-plan-tag">Recommandé</span>}
                  <h3 id={`plan-${plan.id}`}>{plan.name}</h3>
                  <p className="home-plan-desc">{plan.desc}</p>
                  <p className="home-price num">
                    {plan.price} <small>par mois</small>
                  </p>
                  <ul className="home-checks">
                    {plan.items.map((item) => (
                      <li key={item}>
                        <Icon name="check" size={20} />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={`home-btn ${plan.featured ? 'home-btn-primary' : 'home-btn-secondary'}`}
                    onClick={() => onRegister('owner')}
                    aria-describedby={`plan-${plan.id}`}
                  >
                    Créer mon compte
                  </button>
                </article>
              ))}
            </div>
            <p className="home-pricing-note">Tarifs indicatifs, susceptibles d’évoluer.</p>
          </div>
        </section>

        <section className="home-block" aria-labelledby="trust-title">
          <div className="home-wrap">
            <div className="home-section-head">
              <p className="home-eyebrow">Sécurité et confidentialité</p>
              <h2 id="trust-title">Vos données et celles de vos locataires sont protégées.</h2>
            </div>
            <div className="home-trust">
              {TRUST.map((item) => (
                <div className="home-card" key={item.title}>
                  <span className="home-icon-tile">
                    <Icon name={item.icon} size={22} />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="home-block home-block-tight" id="faq" aria-labelledby="faq-title">
          <div className="home-wrap">
            <div className="home-section-head home-center">
              <p className="home-eyebrow">FAQ</p>
              <h2 id="faq-title">Questions fréquentes</h2>
            </div>
            <div className="home-faq">
              {FAQ.map((item, i) => (
                <details key={item.q} open={i === 0}>
                  <summary>
                    {item.q}
                    <Icon name="plus" size={20} />
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <div className="home-wrap">
          <section className="home-cta" aria-labelledby="cta-title">
            <div>
              <h2 id="cta-title">Prêt à simplifier votre gestion locative ?</h2>
              <p>Créez votre espace en deux minutes, sans carte bancaire.</p>
            </div>
            <button
              type="button"
              className="home-btn home-btn-primary home-btn-lg"
              onClick={() => onRegister('owner')}
            >
              Essayer gratuitement
            </button>
          </section>
        </div>
      </main>

      <footer className="home-footer">
        <div className="home-wrap home-footer-grid">
          <div>
            <Logo />
            <p>La gestion locative claire, pour les propriétaires et leurs locataires.</p>
          </div>
          <nav aria-labelledby="footer-product">
            <h2 id="footer-product">Produit</h2>
            <ul>
              {NAV.slice(1).map((item) => (
                <li key={item.href}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-labelledby="footer-account">
            <h2 id="footer-account">Compte</h2>
            <ul>
              <li>
                <button type="button" onClick={onLogin}>
                  Se connecter
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onRegister('owner')}>
                  Créer un compte propriétaire
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onRegister('tenant')}>
                  Créer un compte locataire
                </button>
              </li>
            </ul>
          </nav>
          <nav aria-labelledby="footer-legal">
            <h2 id="footer-legal">Légal</h2>
            <ul>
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
                <button type="button" onClick={() => onOpenLegal('cgv')}>
                  CGV
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenLegal('privacy')}>
                  Confidentialité
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenLegal('contact')}>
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
        </div>
        <p className="home-wrap home-copyright">© 2026 PatrimoineOS</p>
      </footer>
    </div>
  );
}
