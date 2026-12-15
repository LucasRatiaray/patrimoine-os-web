import { Card, CardBody } from '../ui/Card';
import ContactForm from './ContactForm';
import './LegalPages.css';

export type LegalTab = 'mentions-legales' | 'cgu' | 'cgv' | 'privacy' | 'contact';

interface LegalPagesProps {
  activeTab: LegalTab;
  /** Chaque onglet a son adresse : c'est l'application qui change de page. */
  onTabChange: (tab: LegalTab) => void;
}

export default function LegalPages({ activeTab, onTabChange }: LegalPagesProps) {
  // Le focus suit l'onglet ouvert : le lien cliqué disparaît avec l'ancien contenu.
  function openTab(tab: LegalTab) {
    onTabChange(tab);
    document.getElementById(`legal-tab-${tab}`)?.focus();
  }

  return (
    <div
      style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: 'var(--spacing-xl, 32px) var(--spacing-lg, 20px)',
      }}
    >
      {/* Header avec bouton retour */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--spacing-xl, 32px)',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'var(--font-size-3xl)',
              color: 'var(--color-text-primary)',
              margin: '0 0 6px 0',
            }}
          >
            Informations légales et RGPD
          </h1>
          <p
            style={{
              fontSize: 'var(--font-size-sm, 14px)',
              color: 'var(--color-text-secondary, #64748b)',
              margin: 0,
            }}
          >
            PatrimoineOS s’engage pour la transparence, la sécurité et la protection de vos données.
          </p>
        </div>
      </div>

      {/* Onglets de navigation */}
      <div className="legal-tabs" role="tablist">
        {[
          { id: 'mentions-legales', label: 'Mentions légales' },
          { id: 'cgu', label: 'Conditions d’utilisation (CGU)' },
          { id: 'cgv', label: 'Conditions de vente (CGV)' },
          { id: 'privacy', label: 'Confidentialité & RGPD' },
          { id: 'contact', label: 'Contact & DPO' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`legal-tab-${tab.id}`}
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id as LegalTab)}
              className="legal-tab"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Contenu de chaque onglet */}
      <Card style={{ backgroundColor: 'var(--color-bg-card, #ffffff)' }}>
        <CardBody
          style={{
            padding: 'clamp(0px, 3vw, 32px)',
            lineHeight: 1.7,
            overflowWrap: 'break-word',
          }}
        >
          {activeTab === 'mentions-legales' && (
            <article>
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px' }}>
                Mentions légales
              </h2>
              <p style={{ color: 'var(--color-text-muted, #64748b)', fontSize: '13px' }}>
                Dernière mise à jour : 15 décembre 2026
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '24px' }}>
                1. Éditeurs du site
              </h3>
              <p>
                PatrimoineOS est un projet annuel d’études, gratuit et édité à titre non
                professionnel par :
              </p>
              <ul>
                <li>Lucas Ratiaray</li>
                <li>Aziz Nasraoui</li>
              </ul>
              <p>
                Ils sont responsables de la publication. Pour les joindre, utilisez le{' '}
                <button type="button" className="legal-link" onClick={() => openTab('contact')}>
                  formulaire de contact
                </button>
                .
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>2. Hébergeur</h3>
              <p>
                Le site, l’application et la base de données sont hébergés en France par{' '}
                <strong>OVH SAS</strong>, 2 rue Kellermann, 59100 Roubaix, France (RCS Lille
                Métropole 424 761 419).{' '}
                <a
                  className="legal-link"
                  href="https://www.ovhcloud.com/fr/contact/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Contacter OVHcloud
                </a>
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                3. Données personnelles et cookies
              </h3>
              <p>
                L’utilisation de vos données, les prestataires qui les traitent et vos droits sont
                décrits dans la{' '}
                <button type="button" className="legal-link" onClick={() => openTab('privacy')}>
                  politique de confidentialité
                </button>
                . Vos choix sur les cookies se modifient à tout moment depuis le bas de chaque page.
              </p>
            </article>
          )}

          {activeTab === 'cgu' && (
            <article>
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px' }}>
                Conditions Générales d’Utilisation (CGU)
              </h2>
              <p style={{ color: 'var(--color-text-muted, #64748b)', fontSize: '13px' }}>
                Dernière mise à jour : 15 décembre 2026
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '24px' }}>
                Article 1. Objet et champ d’application
              </h3>
              <p>
                Les présentes Conditions Générales d’Utilisation régissent l’accès et l’utilisation
                de la plateforme <strong>PatrimoineOS</strong>, éditée dans le cadre du projet
                annuel de gestion locative et immobilière. Toute connexion et inscription implique
                l’acceptation sans réserve des présentes CGU.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 2. Inscription et sécurité des accès
              </h3>
              <p>
                L’accès aux services de gestion locative et aux quittances nécessite la création
                d’un compte utilisateur. Conformément aux recommandations de la CNIL :
              </p>
              <ul>
                <li>
                  Le mot de passe doit comporter un minimum de 12 caractères intégrant majuscules,
                  minuscules, chiffres et caractères spéciaux.
                </li>
                <li>
                  Le mot de passe expire automatiquement tous les 60 jours et doit être renouvelé.
                </li>
                <li>
                  Le compte fait l’objet d’un verrouillage temporaire en cas de tentatives
                  d’authentification infructueuses répétées.
                </li>
                <li>
                  L’utilisateur peut activer une double authentification (TOTP 2FA) par application
                  d’authentification pour renforcer ses accès.
                </li>
              </ul>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 3. Responsabilité de l’utilisateur
              </h3>
              <p>
                L’utilisateur est seul responsable de la confidentialité de ses identifiants. Toute
                action réalisée depuis son compte est présumée avoir été effectuée par lui. En cas
                de perte, vol ou utilisation non autorisée, l’utilisateur doit réinitialiser son mot
                de passe sans délai.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 4. Disponibilité du service
              </h3>
              <p>
                PatrimoineOS s’efforce de maintenir la plateforme disponible 24h/24 et 7j/7, sous
                réserve des opérations de maintenance programmées et de force majeure.
              </p>
            </article>
          )}

          {activeTab === 'cgv' && (
            <article>
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px' }}>
                Conditions Générales de Vente (CGV)
              </h2>
              <p style={{ color: 'var(--color-text-muted, #64748b)', fontSize: '13px' }}>
                Dernière mise à jour : 15 décembre 2026
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '24px' }}>
                Article 1. Services proposés
              </h3>
              <p>
                PatrimoineOS est un service en ligne de gestion locative destiné aux propriétaires,
                à leurs locataires et aux candidats à la location. Il permet de :
              </p>
              <ul>
                <li>suivre les loyers et générer les quittances au format PDF ;</li>
                <li>publier une annonce, recevoir des candidatures et créer les baux ;</li>
                <li>signaler et suivre les incidents, avec photos ;</li>
                <li>échanger par messagerie entre propriétaire et locataire ;</li>
                <li>conserver les documents et les photos de chaque bien ;</li>
                <li>
                  être prévenu par e-mail ou par notification, et relancer un locataire par e-mail
                  en cas de retard.
                </li>
              </ul>
              <p>
                PatrimoineOS ne propose pas de signature électronique et n’encaisse pas les loyers :
                le bail se signe et le loyer se règle directement entre le propriétaire et le
                locataire. Le propriétaire enregistre ensuite les paiements reçus.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 2. Tarifs et paiement
              </h3>
              <p>
                PatrimoineOS est édité dans le cadre d’un projet annuel d’études.{' '}
                <strong>Son utilisation est actuellement gratuite</strong> : aucun abonnement payant
                ne peut être souscrit et aucun moyen de paiement n’est demandé. Les tarifs mensuels
                présentés sur la page d’accueil sont donnés à titre indicatif et ne donnent lieu à
                aucune facturation.
              </p>
              <p>
                Si une offre payante était proposée, les présentes conditions seraient mises à jour
                avant son ouverture.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 3. Droit de rétractation
              </h3>
              <p>
                Aucune vente n’étant conclue à ce jour, le droit de rétractation n’a pas lieu de
                s’exercer. Pour une éventuelle offre payante, le client consommateur disposerait
                d’un délai de quatorze (14) jours à compter de la conclusion du contrat pour se
                rétracter sans avoir à motiver sa décision, conformément à l’article L. 221-18 du
                Code de la consommation.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 4. Résiliation
              </h3>
              <p>
                L’utilisateur peut cesser d’utiliser le service à tout moment et sans frais, en
                supprimant son compte depuis « Mes données personnelles ».
              </p>
            </article>
          )}

          {activeTab === 'privacy' && (
            <article>
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px' }}>
                Politique de Confidentialité & Protection des Données (RGPD)
              </h2>
              <p style={{ color: 'var(--color-text-muted, #64748b)', fontSize: '13px' }}>
                Conformité Règlement Général sur la Protection des Données (UE 2016/679) & Loi
                Informatique et Libertés
                <br />
                Dernière mise à jour : 15 décembre 2026
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '24px' }}>
                1. Responsable de Traitement et Délégué à la Protection des Données (DPO)
              </h3>
              <p>
                Le responsable du traitement des données est l’équipe de développement du projet
                PatrimoineOS. Pour toute question relative à vos données personnelles, vous pouvez
                contacter notre Délégué à la Protection des Données (DPO) avec le{' '}
                <button type="button" className="legal-link" onClick={() => openTab('contact')}>
                  formulaire de contact
                </button>
                .
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                2. Données personnelles collectées
              </h3>
              <p>
                Dans le cadre de l’exécution du service, nous collectons les données strictement
                nécessaires :
              </p>
              <ul>
                <li>
                  <strong>Identité et contact :</strong> Nom, prénom, adresse e-mail, numéro de
                  téléphone, rôle (Propriétaire / Locataire).
                </li>
                <li>
                  <strong>Sécurité des comptes :</strong> Empreinte chiffrée (hash) du mot de passe
                  (Argon2id/bcrypt), secret TOTP pour la 2FA (chiffré), horodatages des connexions
                  et adresse IP d’accès.
                </li>
                <li>
                  <strong>Données locatives :</strong> Adresses des biens, baux, montants des
                  loyers, quittances et historiques de paiement.
                </li>
              </ul>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                3. Vos droits en vertu du RGPD
              </h3>
              <p>Vous disposez des droits fondamentaux suivants :</p>
              <ul>
                <li>
                  <strong>Droit d’accès et de rectification (Art. 15 & 16 RGPD) :</strong> Consultez
                  et mettez à jour vos données à tout moment depuis votre profil.
                </li>
                <li>
                  <strong>Droit à la portabilité (Art. 20 RGPD) :</strong> Téléchargez l’intégralité
                  de vos données personnelles sous format JSON structuré directement via le bouton «
                  Exporter mes données ».
                </li>
                <li>
                  <strong>Droit à l’effacement (Droit à l’oubli - Art. 17 RGPD) :</strong> Demandez
                  la suppression irrévocable de votre compte et de toutes vos données associées.
                </li>
                <li>
                  <strong>Droit de réclamation :</strong> Vous avez le droit d’introduire une
                  réclamation auprès de la Commission Nationale de l’Informatique et des Libertés
                  (CNIL - cnil.fr).
                </li>
              </ul>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                4. Mesure d’audience et signalement des erreurs
              </h3>
              <p>
                <strong>Mesure d’audience :</strong> uniquement si vous l’acceptez dans le bandeau
                cookies, nous mesurons la fréquentation du site avec Umami, un outil hébergé sur nos
                propres serveurs, sans cookie et sans transmission à un tiers. Les statistiques sont
                agrégées et ne permettent pas de vous identifier. Vous pouvez retirer votre accord à
                tout moment depuis le bandeau cookies.
              </p>
              <p>
                <strong>Signalement des erreurs :</strong> lorsqu’une erreur technique survient, un
                rapport est envoyé au service Sentry (Functional Software, Inc.), dont les données
                sont stockées dans l’Union européenne, afin que nous puissions la corriger. Ce
                rapport ne contient ni adresse IP, ni contenu de formulaire, ni jeton de connexion.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                5. Destinataires et sous-traitants
              </h3>
              <p>
                Vos données ne sont ni vendues ni cédées. Seuls les prestataires techniques suivants
                les traitent pour notre compte, chacun pour sa mission :
              </p>
              <ul>
                <li>
                  <strong>OVH SAS (France) :</strong> hébergement du serveur de l’application et de
                  la base de données, en France.
                </li>
                <li>
                  <strong>Cloudflare, Inc. (États-Unis) :</strong> gestion du nom de domaine et
                  protection du site web ; reçoit l’adresse IP et les requêtes des visiteurs du
                  site.
                </li>
                <li>
                  <strong>Cloudflare R2 et Backblaze, Inc. (États-Unis) :</strong> stockage des
                  copies de sauvegarde de la base de données et des documents, dans des centres de
                  données situés dans l’Union européenne.
                </li>
                <li>
                  <strong>Resend (États-Unis) :</strong> envoi des e-mails du service (vérification
                  d’adresse, liens de connexion, rappels) et des messages du formulaire de contact ;
                  reçoit votre adresse e-mail et le contenu de ces messages.
                </li>
                <li>
                  <strong>Google LLC (États-Unis) :</strong> uniquement si vous choisissez « Se
                  connecter avec Google » ; Google nous transmet alors votre nom et votre adresse
                  e-mail.
                </li>
                <li>
                  <strong>Functional Software, Inc. (Sentry, États-Unis) :</strong> signalement des
                  erreurs techniques, avec stockage dans l’Union européenne (voir section 4).
                </li>
                <li>
                  <strong>OpenStreetMap Foundation (Royaume-Uni) :</strong> fond de carte des biens
                  ; reçoit l’adresse IP du navigateur qui affiche la carte.
                </li>
              </ul>
              <p>
                Lorsque le prestataire est établi hors de l’Union européenne, le transfert est
                encadré par le cadre de protection des données UE-États-Unis (Data Privacy
                Framework) ou par les clauses contractuelles types de la Commission européenne. Le
                Royaume-Uni bénéficie d’une décision d’adéquation de la Commission européenne.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                6. Politique de conservation et sécurité
              </h3>
              <p>
                L’application et la base de données sont hébergées en France, avec des sauvegardes
                redondantes stockées dans l’Union européenne (politique 3-2-1). Les mots de passe et
                secrets 2FA sont hachés ou chiffrés. En cas d’inactivité prolongée supérieure à 36
                mois, le compte est archivé puis supprimé.
              </p>
            </article>
          )}

          {activeTab === 'contact' && (
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
                Contactez l’Équipe & le Délégué à la Protection des Données
              </h2>
              <p style={{ color: 'var(--color-text-secondary, #64748b)', marginBottom: '24px' }}>
                Une question sur vos données personnelles, un problème technique ou une demande
                d’exercice de vos droits RGPD ? Remplissez le formulaire ci-dessous. Pour joindre le
                DPO, gardez l’objet « Exercice des droits RGPD ».
              </p>

              <ContactForm />
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
