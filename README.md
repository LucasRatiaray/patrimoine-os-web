# PatrimoineOS - Front-end

Ce projet constitue l'interface utilisateur de **PatrimoineOS**, une application de gestion de patrimoine immobilier pour les propriétaires et les locataires.

## 🚀 Technologies utilisées

L'application est développée avec les technologies suivantes :
- **React 19** : Framework principal pour l'interface utilisateur.
- **Vite** : Outil de build et serveur de développement rapide.
- **Zustand** : Gestion simplifiée de l'état global (ex. thèmes, authentification).
- **Axios** : Client HTTP pour communiquer avec l'API Back-end.
- **Vanilla CSS** : Styles personnalisés et flexibles sans frameworks CSS lourds.
- **Vitest & React Testing Library** : Suite de tests unitaires et d'intégration.
- **ESLint & Prettier** : Formatage et qualité de code.

---

## 🛠️ Installation et Lancement

Pour démarrer le projet en local, suivez ces étapes :

### 1. Cloner et installer les dépendances
```bash
# Se placer dans le dossier frontend
cd frontend

# Installer les dépendances
npm install
```

### 2. Démarrer le serveur de développement
```bash
npm run dev
```
L'application sera accessible par défaut sur `http://localhost:5173`.

### 3. Exécuter d'autres commandes
- **Lancer les tests :** `npm run test`
- **Compiler pour la production :** `npm run build`
- **Vérifier le code (Linter) :** `npm run lint`
- **Aperçu du build de production :** `npm run preview`

---

## 📊 Jeux de Données (Mock Data)

Afin de pouvoir utiliser l'application de manière autonome (lorsque le back-end n'est pas démarré ou disponible), le projet frontend utilise des jeux de données fictifs (mock data).

Ces jeux de données sont structurés et accessibles dans les fichiers de services. Voici leur description complète :

### 1. Liste des Biens Immobiliers (`MOCK_PROPERTIES`)
* Fichier source : [propertyService.ts](file:///c:/Users/mnasr/Desktop/projet%20annuel/frontend/src/services/propertyService.ts)
* Types TypeScript : [property.ts](file:///c:/Users/mnasr/Desktop/projet%20annuel/frontend/src/types/property.ts)

Le jeu de données comprend **12 biens immobiliers** répartis dans différentes villes de France avec les statuts suivants : `libre`, `occupé`, ou `travaux`.

#### Schéma d'un Bien (`Property`)
| Champ | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Identifiant unique (ex: `prop-1`) |
| `name` | `string` | Nom de la propriété |
| `address` | `string` | Adresse postale complète |
| `status` | `'libre' \| 'occupé' \| 'travaux'` | État d'occupation ou de travaux |
| `monthlyRent` | `number` | Loyer mensuel hors charges (€) |
| `charges` | `number` | Charges mensuelles (€) |
| `deposit` | `number` | Dépôt de garantie (€) |
| `dpe` | `string` | Diagnostic de Performance Énergétique |
| `addedDate` | `string` | Date d'ajout au format ISO |
| `description` | `string` | Description textuelle détaillée |
| `tenantName` | `string` (optionnel) | Nom du locataire (si `occupé`) |
| `leaseStart` | `string` (optionnel) | Date de début du bail |
| `leaseDuration`| `string` (optionnel) | Durée et type de bail |


### 2. Synthèse Dashboard Propriétaire (`MOCK_OWNER_SUMMARY`)
* Fichier source : [dashboardService.ts](file:///c:/Users/mnasr/Desktop/projet%20annuel/frontend/src/services/dashboardService.ts)
* Types TypeScript : [dashboard.ts](file:///c:/Users/mnasr/Desktop/projet%20annuel/frontend/src/types/dashboard.ts)

Contient les indicateurs clés de performance (KPIs), les alertes de retard de paiement, l'activité récente et la liste des biens performants pour le propriétaire connecté.

#### Indicateurs Clés (KPIs)
- **Taux d'occupation :** `86.4%`
- **Total des loyers mensuels collectés :** `124 680 €`
- **Montant total des impayés/retards :** `12 340 €`
- **Nombre de locataires en retard :** `3`
- **Tickets d'incidents ouverts :** `2`
- **Nombre total de biens possédés :** `28` (dont `24` occupés/loués, `2` vacants, `2` en visite)

#### Alertes de Retards de Paiement Actives
1. **Marc Lefebvre** - 12 Rue du Faubourg, 75010 Paris : `1250 €` (retard de 18 jours, sévérité *élevée*)
2. **Sophie Moreau** - 8 Avenue Victor Hugo, 69006 Lyon : `890 €` (retard de 9 jours, sévérité *élevée*)
3. **Pierre Durand** - 4 Chemin des Lilas, 13008 Marseille : `740 €` (retard de 5 jours, sévérité *moyenne*)

#### Activité Récente (Historique)
- Réception de loyer de **Alice Martin** (Apt. 3B, Montpellier) : `+980 €`
- Nouveau bail signé par **Thomas Bernard** (Studio, Nantes)
- Déclaration d'un incident de fuite dans la cuisine (12 Rue du Faubourg, Paris)
- Réception de loyer de **Camille Robert** (T2, Bordeaux) : `+1100 €`
- Génération automatique des quittances pour Janvier 2026 (7 biens)

---

## 🔑 Comptes de test (Mock Accounts)

Si le serveur back-end est hors ligne ou indisponible, vous pouvez vous connecter avec les comptes de test locaux suivants. Tous utilisent le mot de passe : **`Password123!`**.

| Rôle | Adresse E-mail | Utilisateur | Description |
| :--- | :--- | :--- | :--- |
| **Propriétaire (OWNER)** | `owner@example.com` | Jean Dupont | Accès complet aux tableaux de bord de gestion et aux propriétés. |
| **Locataire (TENANT)** | `tenant@example.com` | Marc Loca | Accès au portail locataire (loyers, messagerie, documents). |
| **Administrateur (ADMIN)** | `admin@example.com` | Sophie Admin | Accès aux outils d'administration globale. |
| **Suspendu (SUSPENDED)** | `blocked@example.com` | Pierre Bloque | Compte suspendu (bloqué à la connexion). |

---

## 🛠️ Code de repli (Fallback)

Les fonctions de connexion (`LoginPage.tsx`), de récupération des biens (`fetchProperties`) et de synthèse du dashboard (`fetchOwnerSummary`) intègrent un mécanisme de repli automatique (fallback) en cas de défaillance réseau ou d'absence du back-end. Elles effectuent la validation, le filtrage (recherche, statut), le tri (date, loyer) et la pagination côté client directement sur ces données locales afin de garantir une expérience utilisateur fluide en mode autonome.

## Production

`Dockerfile` (cible `prod`) : build Vite puis nginx sans droits root. Les
adresses sont intégrées au build :

| Argument de build | Exemple |
| --- | --- |
| `VITE_API_URL` | `https://patrimoine-os.me/api/v1` |
| `VITE_SITE_URL` | `https://patrimoine-os.me` (robots.txt, sitemap) |
| `VITE_SENTRY_DSN` | DSN du projet « Site » dans GlitchTip (facultatif) |
| `VITE_PLAUSIBLE_SRC`, `VITE_PLAUSIBLE_DOMAIN` | mesure d'audience, chargée après consentement (facultatif) |

La CI construit et publie l'image sur GHCR à chaque push sur `main` puis la
déploie. Infrastructure : dépôt
[patrimoine-os-infra](https://github.com/LucasRatiaray/patrimoine-os-infra).
