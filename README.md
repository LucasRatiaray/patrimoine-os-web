# PatrimoineOS — Site web

Interface web de **PatrimoineOS**, l'application de gestion locative pour
propriétaires particuliers et locataires. Elle s'appuie sur l'API
[patrimoine-os-api](https://github.com/LucasRatiaray/patrimoine-os-api).

| Dépôt | Rôle |
| --- | --- |
| [patrimoine-os-api](https://github.com/LucasRatiaray/patrimoine-os-api) | API NestJS, base PostgreSQL, e-mails, WebSocket |
| **patrimoine-os-web** (ce dépôt) | site web React |
| [patrimoine-os-mobile](https://github.com/LucasRatiaray/patrimoine-os-mobile) | application Android / iOS de l'espace locataire |
| [patrimoine-os-e2e](https://github.com/Nasraoui1/patrimoine-os-e2e) | tests de bout en bout (Playwright) |

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Démarrage en local](#démarrage-en-local)
- [Variables d'environnement](#variables-denvironnement)
- [Commandes](#commandes)
- [Tests et qualité](#tests-et-qualité)
- [Dépannage](#dépannage)
- [Production](#production)

## Fonctionnalités

| Espace | Ce qu'on peut y faire |
| --- | --- |
| Public | page d'accueil, inscription, connexion (mot de passe, lien magique, Google, double authentification), mot de passe oublié, pages légales, bandeau cookies |
| Propriétaire | tableau de bord, biens (photos, documents, carte), locataires, baux, loyers (relances, mises en demeure), incidents, candidatures reçues, messagerie, simulateur de rendement (« Conseiller ») |
| Locataire | tableau de bord, quittances en PDF, signalement et suivi d'incidents, messagerie avec le bailleur |
| Candidat | dépôt et suivi d'un dossier de location |
| Administrateur | indicateurs de la plateforme, gestion des comptes (suspendre, réactiver, déverrouiller) |
| Tous | notifications dans l'application, thème clair / sombre, export et suppression de ses données (RGPD) |

## Architecture

**Technologies** : React 19, TypeScript, Vite, Zustand (état global), Axios
(appels à l'API avec renouvellement automatique de la session),
socket.io-client (messagerie temps réel), Leaflet (cartes), CSS natif avec
jetons de design (voir [design_tokens.md](design_tokens.md)), Vitest et
Testing Library.

```
src/
  main.tsx            point d'entrée : thème, suivi des erreurs, mesure d'audience
  App.tsx             navigation entre les pages et contrôle d'accès par rôle
  components/         une page ou une fonctionnalité par dossier
    auth/             connexion, inscription, lien magique, retour Google
    home/ legal/      page d'accueil, pages légales
    dashboard/        tableaux de bord propriétaire et locataire
    properties/ tenants/ rents/   gestion locative
    advisor/          simulateur de rendement
    admin/            espace administrateur
    layout/           structure des pages, menu, cloche de notifications
    ui/               composants réutilisables (boutons, champs, badges…)
  services/           appels à l'API, un fichier par domaine (apiClient.ts : client commun)
  store/              session (authStore) et thème (themeStore)
  hooks/ types/       hooks partagés, types TypeScript
  styles/ index.css   styles globaux et jetons de design
public/               icônes et logo
```

Le site appelle l'API à l'adresse `VITE_API_URL`. La session repose sur un
jeton d'accès gardé en mémoire et un refresh token en cookie httpOnly posé par
l'API (illisible par JavaScript). Le navigateur ne conserve que le profil de
l'utilisateur connecté (`localStorage`, clé `auth-storage`).

## Prérequis

| Outil | Version |
| --- | --- |
| [Node.js](https://nodejs.org) | 22 LTS ou plus récent (npm inclus) |
| Git | récent |
| **L'API lancée** | voir le [README de patrimoine-os-api](https://github.com/LucasRatiaray/patrimoine-os-api#démarrage-en-local) |

Le site seul affiche l'accueil, mais sans API, la connexion et toutes les pages
connectées répondent « Serveur injoignable ».

## Démarrage en local

Commencer par l'API (base, migrations, données de démonstration, `npm run
start:dev`), puis dans un autre terminal :

```bash
# 1. Récupérer le code
git clone https://github.com/LucasRatiaray/patrimoine-os-web.git
cd patrimoine-os-web

# 2. Installer les dépendances
npm install

# 3. Créer la configuration locale (valeurs prêtes pour le développement)
cp .env.example .env

# 4. Lancer le site
npm run dev
```

Ouvrir **http://localhost:5173**. Se connecter avec un compte de démonstration
créé par le seed de l'API (mot de passe : celui passé dans `SEED_PASSWORD`) :

| Compte | Espace |
| --- | --- |
| `proprietaire@patrimoine-os.example` | propriétaire, avec biens, loyers, incidents et une candidature |
| `chloe.bernard@patrimoine-os.example` | locataire |
| `candidat@patrimoine-os.example` | candidat |
| `admin@patrimoine-os.example` | administrateur |

Pour créer un nouveau compte, s'inscrire depuis le site : l'e-mail de
vérification arrive dans Mailpit (http://localhost:8026), lancé avec l'API.

## Variables d'environnement

Fichier `.env` (modèle : [`.env.example`](.env.example)). Les variables
`VITE_*` sont intégrées au code au lancement de `npm run dev` ou au build :
**relancer le serveur** après une modification.

| Variable | Obligatoire | Valeur locale | Rôle |
| --- | --- | --- | --- |
| `VITE_API_URL` | oui | `http://localhost:3000/api/v1` | adresse de l'API, préfixe compris |
| `VITE_SITE_URL` | build | `http://localhost:5173` | adresse publique du site (robots.txt, sitemap.xml) |
| `VITE_SENTRY_DSN` | non | vide | signalement des erreurs vers Sentry ou GlitchTip |
| `VITE_SENTRY_ENVIRONMENT` | non | `development` | environnement affiché dans les rapports |
| `VITE_PLAUSIBLE_SRC` / `VITE_PLAUSIBLE_DOMAIN` | non | vides | mesure d'audience Plausible, chargée seulement après accord dans le bandeau cookies |
| `VITE_APP_RELEASE` | non | `dev` | version affichée dans les rapports d'erreur |

L'origine du site (`http://localhost:5173`) doit figurer dans `CORS_ORIGIN`
côté API : c'est le cas avec le `.env.example` de l'API.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | serveur de développement (http://localhost:5173, rechargement instantané) |
| `npm run build` | vérification TypeScript puis build de production (`dist/`) |
| `npm run preview` | sert le build de production en local |
| `npm test` | tests (Vitest) |
| `npm run lint` | ESLint |
| `docker compose -f compose.dev.yml up` | serveur de développement dans un conteneur |

## Tests et qualité

- **Tests** (Vitest + Testing Library) à côté des composants (`*.test.tsx`) :
  rendu, interactions, accessibilité, services. Les parcours complets dans un
  vrai navigateur sont dans
  [patrimoine-os-e2e](https://github.com/Nasraoui1/patrimoine-os-e2e).
- **Avant chaque commit** (Husky + lint-staged) : ESLint et Prettier sur les
  fichiers modifiés.
- **CI** (GitHub Actions, `.github/workflows/react-ci.yml`) : lint, format,
  typage, tests, build, puis publication de l'image Docker.

## Dépannage

| Symptôme | Cause et solution |
| --- | --- |
| « Serveur injoignable » à la connexion | l'API n'est pas lancée (http://localhost:3000/api/v1/health doit répondre), ou `VITE_API_URL` est faux, ou l'origine du site manque dans `CORS_ORIGIN` de l'API |
| `npm install` échoue avec `ERESOLVE` | fichier `.npmrc` absent (il active `legacy-peer-deps`) : récupérer la dernière version du dépôt |
| Port 5173 occupé | Vite prend le port suivant (5174…) : l'ajouter à `CORS_ORIGIN` de l'API, ou libérer le 5173 |
| Pas de bouton « Continuer avec Google » | connexion Google non configurée côté API (variables `GOOGLE_*`) : facultatif |
| Une modification de `.env` n'a pas d'effet | relancer `npm run dev` |

## Production

Le `Dockerfile` (cible `prod`) construit le site avec les variables `VITE_*`
passées en arguments de build, puis le sert avec nginx sans droits root
(port 8080, healthcheck `/healthz`). Au build, `render-nginx-conf.sh` génère les
en-têtes de sécurité (CSP limitée à l'API et aux outils configurés, HSTS,
anti-iframe) à partir de ces mêmes variables. Les fichiers de `/assets/` sont
mis en cache un an, `index.html` jamais.

```bash
docker build --target prod -t patrimoine-os-web \
  --build-arg VITE_API_URL=https://api.exemple.fr/api/v1 \
  --build-arg VITE_SITE_URL=https://exemple.fr .
```
