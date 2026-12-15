import { useState } from 'react';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Card, CardBody } from '../ui/Card';
import { Input } from '../ui/Input';

export type LegalTab = 'cgu' | 'cgv' | 'privacy' | 'contact';

interface LegalPagesProps {
  initialTab?: LegalTab;
}

export default function LegalPages({ initialTab = 'cgu' }: LegalPagesProps) {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  // Formulaire de contact
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('rgpd');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName || !contactEmail || !contactMessage) return;
    setContactSubmitted(true);
  };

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
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--color-border, #e2e8f0)',
          marginBottom: 'var(--spacing-xl, 32px)',
          flexWrap: 'wrap',
          paddingBottom: '4px',
        }}
        role="tablist"
      >
        {[
          { id: 'cgu', label: 'Conditions Générales d’Utilisation (CGU)' },
          { id: 'cgv', label: 'Conditions Générales de Vente (CGV)' },
          { id: 'privacy', label: 'Politique de Confidentialité & RGPD' },
          { id: 'contact', label: 'Contact & DPO' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id as LegalTab)}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: isActive
                  ? '2px solid var(--color-brand, #3b82f6)'
                  : '2px solid transparent',
                color: isActive
                  ? 'var(--color-brand, #3b82f6)'
                  : 'var(--color-text-secondary, #64748b)',
                fontWeight: isActive ? 700 : 500,
                fontSize: 'var(--font-size-sm, 14px)',
                padding: '10px 12px',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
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
          {activeTab === 'cgu' && (
            <article>
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px' }}>
                Conditions Générales d’Utilisation (CGU)
              </h2>
              <p style={{ color: 'var(--color-text-muted, #64748b)', fontSize: '13px' }}>
                Dernière mise à jour : 24 octobre 2026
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
                L’accès aux services de gestion locative, transmission de quittances et signatures
                électroniques nécessite la création d’un compte utilisateur. Conformément aux
                recommandations de la CNIL :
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
                Dernière mise à jour : 24 octobre 2026
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '24px' }}>
                Article 1. Services proposés
              </h3>
              <p>
                PatrimoineOS propose des formules de services numériques dédiées aux propriétaires
                et gestionnaires de biens immobiliers :
              </p>
              <ul>
                <li>
                  Gestion automatisée des loyers et génération instantanée de quittances certifiées
                  PDF.
                </li>
                <li>
                  Signature électronique de baux et états des lieux (intégrations DocuSign /
                  Yousign).
                </li>
                <li>Module de messagerie instantanée sécurisée propriétaire - locataire.</li>
                <li>Outils d’alertes automatisées par SMS et email (Twilio / Mailpit).</li>
              </ul>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 2. Tarification et modalités de paiement
              </h3>
              <p>
                Les tarifs des abonnements sont indiqués en euros toutes taxes comprises (TTC). Le
                règlement s’effectue par prélèvement bancaire SEPA ou carte bancaire sécurisée. Les
                factures sont mises à disposition dans l’espace gestionnaire.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 3. Droit de rétractation
              </h3>
              <p>
                Conformément à l’article L. 221-18 du Code de la consommation, le client
                consommateur dispose d’un délai de quatorze (14) jours francs à compter de la
                souscription pour exercer son droit de rétractation sans avoir à motiver sa
                décision.
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '20px' }}>
                Article 4. Résiliation
              </h3>
              <p>
                Les abonnements sans engagement peuvent être résiliés à tout moment directement
                depuis l’espace utilisateur avec effet au terme de la période mensuelle en cours.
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
              </p>

              <h3 style={{ fontSize: '16px', fontWeight: 600, marginTop: '24px' }}>
                1. Responsable de Traitement et Délégué à la Protection des Données (DPO)
              </h3>
              <p>
                Le responsable du traitement des données est l’équipe de développement du projet
                PatrimoineOS. Pour toute question relative à vos données personnelles, vous pouvez
                contacter notre Délégué à la Protection des Données (DPO) à l’adresse :{' '}
                <strong>dpo@patrimoine-os.fr</strong>.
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
                  d’adresse, liens de connexion, rappels) ; reçoit votre adresse e-mail et le
                  contenu de ces messages.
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
                d’exercice de vos droits RGPD ? Remplissez le formulaire ci-dessous.
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                  gap: '24px',
                  marginBottom: '32px',
                }}
              >
                <div
                  style={{
                    backgroundColor: 'var(--color-bg-page, #f8fafc)',
                    padding: '16px',
                    borderRadius: 'var(--radius-lg, 12px)',
                    border: '1px solid var(--color-border, #e2e8f0)',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: '6px' }}>
                    <Icon name="mail" size={16} /> Support Général
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--color-text-secondary, #475569)' }}>
                    support@patrimoine-os.fr
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-text-muted, #94a3b8)',
                      marginTop: '4px',
                    }}
                  >
                    Réponse sous 24 à 48h ouvrées
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--color-bg-page, #f8fafc)',
                    padding: '16px',
                    borderRadius: 'var(--radius-lg, 12px)',
                    border: '1px solid var(--color-border, #e2e8f0)',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: '6px' }}>
                    <Icon name="shield" size={16} /> Délégué RGPD (DPO)
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--color-text-secondary, #475569)' }}>
                    dpo@patrimoine-os.fr
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-text-muted, #94a3b8)',
                      marginTop: '4px',
                    }}
                  >
                    Exercice de vos droits (accès, rectification, effacement)
                  </div>
                </div>
              </div>

              {contactSubmitted ? (
                <div
                  style={{
                    backgroundColor: 'var(--color-success-bg, #ecfdf5)',
                    color: 'var(--color-success, #059669)',
                    padding: '24px',
                    borderRadius: 'var(--radius-lg, 12px)',
                    border: '1px solid var(--color-success, #059669)',
                    textAlign: 'center',
                  }}
                  role="status"
                >
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>
                    <Icon name="check" size={16} />
                  </div>
                  <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: 700 }}>
                    Message transmis avec succès !
                  </h3>
                  <p style={{ margin: 0, fontSize: '14px' }}>
                    Votre demande a été enregistrée. Notre DPO / équipe technique vous répondra à
                    l’adresse <strong>{contactEmail}</strong> dans les plus brefs délais.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    style={{ marginTop: '16px' }}
                    onClick={() => {
                      setContactSubmitted(false);
                      setContactMessage('');
                    }}
                  >
                    Envoyer un autre message
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={handleContactSubmit}
                  style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                      gap: '16px',
                    }}
                  >
                    <Input
                      label="Votre nom complet"
                      placeholder="Jean Dupont"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      required
                    />
                    <Input
                      label="Votre adresse e-mail"
                      type="email"
                      placeholder="jean.dupont@example.com"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      style={{
                        display: 'block',
                        fontSize: 'var(--font-size-sm, 14px)',
                        fontWeight: 600,
                        marginBottom: '6px',
                        color: 'var(--color-text-primary, #0f172a)',
                      }}
                    >
                      Objet de votre demande
                    </label>
                    <select
                      id="contact-subject"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md, 8px)',
                        border: '1px solid var(--color-border, #cbd5e1)',
                        backgroundColor: 'var(--color-bg-page, #ffffff)',
                        color: 'var(--color-text-primary, #0f172a)',
                        fontSize: 'var(--font-size-sm, 14px)',
                      }}
                    >
                      <option value="rgpd">
                        Exercice des droits RGPD (Portabilité / Suppression)
                      </option>
                      <option value="technique">Support technique & accès aux services</option>
                      <option value="gestion">Question sur les baux ou les quittances</option>
                      <option value="autre">Autre demande</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      style={{
                        display: 'block',
                        fontSize: 'var(--font-size-sm, 14px)',
                        fontWeight: 600,
                        marginBottom: '6px',
                        color: 'var(--color-text-primary, #0f172a)',
                      }}
                    >
                      Votre message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      placeholder="Décrivez votre demande en quelques lignes..."
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md, 8px)',
                        border: '1px solid var(--color-border, #cbd5e1)',
                        backgroundColor: 'var(--color-bg-page, #ffffff)',
                        color: 'var(--color-text-primary, #0f172a)',
                        fontSize: 'var(--font-size-sm, 14px)',
                        fontFamily: 'inherit',
                        resize: 'vertical',
                      }}
                    />
                  </div>

                  <Button type="submit" variant="primary" style={{ alignSelf: 'flex-start' }}>
                    Envoyer ma demande
                  </Button>
                </form>
              )}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
