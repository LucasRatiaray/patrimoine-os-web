import { useState } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Card, CardHeader, CardTitle, CardBody, CardFooter } from './ui/Card';
import { Modal } from './ui/Modal';

interface ColorToken {
  name: string;
  variable: string;
  lightValue: string;
  darkValue: string;
  category: string;
}

const colorTokens: ColorToken[] = [
  {
    name: 'Marque',
    variable: '--color-brand',
    lightValue: '#0F766E',
    darkValue: '#2DD4BF',
    category: 'Marque',
  },
  {
    name: 'Marque (survol)',
    variable: '--color-brand-hover',
    lightValue: '#115E59',
    darkValue: '#5EEAD4',
    category: 'Marque',
  },
  {
    name: 'Marque (fond)',
    variable: '--color-brand-bg',
    lightValue: '#E7F5F3',
    darkValue: '#0D2A28',
    category: 'Marque',
  },
  {
    name: 'Graphiques',
    variable: '--color-chart',
    lightValue: '#0D9488',
    darkValue: '#11A89A',
    category: 'Marque',
  },
  {
    name: 'Succès (payé, libre)',
    variable: '--color-success',
    lightValue: '#067647',
    darkValue: '#47CD89',
    category: 'États',
  },
  {
    name: 'Succès (fond)',
    variable: '--color-success-bg',
    lightValue: '#ECFDF3',
    darkValue: '#0C2A1C',
    category: 'États',
  },
  {
    name: 'Attention (à venir, urgent)',
    variable: '--color-warning',
    lightValue: '#B54708',
    darkValue: '#FDB022',
    category: 'États',
  },
  {
    name: 'Attention (fond)',
    variable: '--color-warning-bg',
    lightValue: '#FFFAEB',
    darkValue: '#2E1D05',
    category: 'États',
  },
  {
    name: 'Danger (retard, impayé)',
    variable: '--color-danger',
    lightValue: '#B42318',
    darkValue: '#F97066',
    category: 'États',
  },
  {
    name: 'Danger (fond)',
    variable: '--color-danger-bg',
    lightValue: '#FEF3F2',
    darkValue: '#2F0F0C',
    category: 'États',
  },
  {
    name: 'Information',
    variable: '--color-info',
    lightValue: '#175CD3',
    darkValue: '#84CAFF',
    category: 'États',
  },
  {
    name: 'Information (fond)',
    variable: '--color-info-bg',
    lightValue: '#EFF8FF',
    darkValue: '#0B2240',
    category: 'États',
  },
  {
    name: 'Fond de page',
    variable: '--color-bg-page',
    lightValue: '#F7F7F5',
    darkValue: '#0C1016',
    category: 'Neutres',
  },
  {
    name: 'Fond des cartes',
    variable: '--color-bg-card',
    lightValue: '#FFFFFF',
    darkValue: '#131922',
    category: 'Neutres',
  },
  {
    name: 'Survol',
    variable: '--color-bg-hover',
    lightValue: '#F2F4F3',
    darkValue: '#1B2330',
    category: 'Neutres',
  },
  {
    name: 'Texte principal',
    variable: '--color-text-primary',
    lightValue: '#0B1220',
    darkValue: '#F4F6F8',
    category: 'Neutres',
  },
  {
    name: 'Texte courant',
    variable: '--color-text-secondary',
    lightValue: '#2B3445',
    darkValue: '#D5DAE1',
    category: 'Neutres',
  },
  {
    name: 'Texte secondaire',
    variable: '--color-text-muted',
    lightValue: '#4D5869',
    darkValue: '#A6AFBB',
    category: 'Neutres',
  },
  {
    name: 'Bordure',
    variable: '--color-border',
    lightValue: '#E4E7EC',
    darkValue: '#242C38',
    category: 'Neutres',
  },
  {
    name: 'Bordure de champ',
    variable: '--color-border-strong',
    lightValue: '#C9CFD8',
    darkValue: '#364152',
    category: 'Neutres',
  },
];

export default function DesignSystemShowcase() {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [inputError, setInputError] = useState('');

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);
    if (val.length < 3 && val.length > 0) {
      setInputError('Le texte doit faire au moins 3 caractères.');
    } else {
      setInputError('');
    }
  };

  return (
    <div
      style={{
        padding: 'clamp(0px, 3vw, 32px)',
        overflowWrap: 'anywhere',
        maxWidth: '1200px',
        margin: '0 auto',
      }}
    >
      <header
        style={{
          marginBottom: 'var(--spacing-2xl)',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: 'var(--spacing-md)',
        }}
      >
        <h2
          style={{
            fontSize: 'var(--font-size-3xl)',
            marginBottom: 'var(--spacing-xs)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-sm)',
          }}
        >
          Charte graphique et composants
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-lg)' }}>
          Système de design unifié et bibliothèque de composants (`Button`, `Input`, `Card`,
          `Modal`).
        </p>
      </header>

      <section style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <h2
          style={{
            borderLeft: '4px solid var(--color-brand)',
            paddingLeft: 'var(--spacing-sm)',
            marginBottom: 'var(--spacing-lg)',
          }}
        >
          1. Palette de Couleurs
        </h2>
        {['Marque', 'États', 'Neutres'].map((category) => (
          <div key={category} style={{ marginBottom: 'var(--spacing-xl)' }}>
            <h3
              style={{
                fontSize: 'var(--font-size-lg)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--color-text-muted)',
                marginBottom: 'var(--spacing-md)',
              }}
            >
              {category}
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))',
                gap: 'var(--spacing-md)',
              }}
            >
              {colorTokens
                .filter((token) => token.category === category)
                .map((token) => (
                  <div
                    key={token.variable}
                    onClick={() => copyToClipboard(`var(${token.variable})`)}
                    style={{
                      backgroundColor: 'var(--color-bg-card)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-lg)',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      boxShadow: 'var(--color-shadow)',
                      transition: 'transform var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    <div
                      style={{
                        backgroundColor: `var(${token.variable})`,
                        height: '100px',
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    />
                    <div style={{ padding: 'var(--spacing-md)' }}>
                      <div
                        style={{
                          fontWeight: 'var(--font-weight-semibold)',
                          color: 'var(--color-text-primary)',
                        }}
                      >
                        {token.name}
                      </div>
                      <code
                        style={{
                          display: 'block',
                          marginTop: 'var(--spacing-xs)',
                          fontSize: 'var(--font-size-xs)',
                        }}
                      >
                        var({token.variable})
                      </code>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginTop: 'var(--spacing-sm)',
                          fontSize: 'var(--font-size-xs)',
                          color: 'var(--color-text-muted)',
                        }}
                      >
                        <span>Clair: {token.lightValue}</span>
                        <span>Sombre: {token.darkValue}</span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </section>

      <section style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <h2
          style={{
            borderLeft: '4px solid var(--color-brand)',
            paddingLeft: 'var(--spacing-sm)',
            marginBottom: 'var(--spacing-lg)',
          }}
        >
          2. Typographie
        </h2>
        <div
          style={{
            backgroundColor: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--spacing-lg)',
            boxShadow: 'var(--color-shadow)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
            <div>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                Titre 1 (4xl - Semibold)
              </span>
              <h1 style={{ margin: 0 }}>Appartement 3 pièces – 72 m²</h1>
            </div>
            <div>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                Titre 2 (3xl - Semibold)
              </span>
              <h2 style={{ margin: 0 }}>Fiche complète – Appartement 3 pièces</h2>
            </div>
            <div>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                Titre 3 (2xl - Semibold)
              </span>
              <h3 style={{ margin: 0 }}>Opérations & Paiements</h3>
            </div>
            <div>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                Titre 4 (xl - Semibold)
              </span>
              <h4 style={{ margin: 0 }}>Planification & Dossiers</h4>
            </div>
            <div>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                Texte Standard (base - Normal)
              </span>
              <p style={{ margin: 0 }}>
                24 Rue de la République, 75011 Paris. Suivi des loyers en temps réel avec statut.
              </p>
            </div>
            <div>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                Texte Secondaire (sm - Normal)
              </span>
              <p
                style={{
                  margin: 0,
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                Dernière modification: 12/06/2026 par Claire Dupont.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <h2
          style={{
            borderLeft: '4px solid var(--color-brand)',
            paddingLeft: 'var(--spacing-sm)',
            marginBottom: 'var(--spacing-lg)',
          }}
        >
          3. Espacements (Spacing)
        </h2>
        <div
          style={{
            backgroundColor: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--spacing-lg)',
            boxShadow: 'var(--color-shadow)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
            {[
              { token: '--spacing-xs', pixel: '4px', value: 'var(--spacing-xs)' },
              { token: '--spacing-sm', pixel: '8px', value: 'var(--spacing-sm)' },
              { token: '--spacing-md', pixel: '16px', value: 'var(--spacing-md)' },
              { token: '--spacing-lg', pixel: '24px', value: 'var(--spacing-lg)' },
              { token: '--spacing-xl', pixel: '32px', value: 'var(--spacing-xl)' },
              { token: '--spacing-2xl', pixel: '48px', value: 'var(--spacing-2xl)' },
            ].map((space) => (
              <div key={space.token} style={{ display: 'flex', alignItems: 'center' }}>
                <div
                  style={{
                    width: '150px',
                    fontWeight: 'var(--font-weight-semibold)',
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  {space.token} ({space.pixel})
                </div>
                <div
                  style={{
                    backgroundColor: 'var(--color-brand-bg)',
                    border: '1px solid var(--color-brand)',
                    height: '24px',
                    width: space.value,
                    borderRadius: 'var(--radius-sm)',
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <h2
          style={{
            borderLeft: '4px solid var(--color-brand)',
            paddingLeft: 'var(--spacing-sm)',
            marginBottom: 'var(--spacing-lg)',
          }}
        >
          4. Bibliothèque de Composants de Base
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xl)' }}>
          <div
            style={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-lg)',
              boxShadow: 'var(--color-shadow)',
            }}
          >
            <h3 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 'var(--spacing-md)' }}>
              Composant : Button
            </h3>

            <h4
              style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                marginBottom: 'var(--spacing-sm)',
              }}
            >
              Variantes
            </h4>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--spacing-sm)',
                marginBottom: 'var(--spacing-lg)',
              }}
            >
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="ghost">Ghost</Button>
            </div>

            <h4
              style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                marginBottom: 'var(--spacing-sm)',
              }}
            >
              Tailles
            </h4>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 'var(--spacing-sm)',
                marginBottom: 'var(--spacing-lg)',
              }}
            >
              <Button size="sm">Small (sm)</Button>
              <Button size="md">Medium (md)</Button>
              <Button size="lg">Large (lg)</Button>
            </div>

            <h4
              style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                marginBottom: 'var(--spacing-sm)',
              }}
            >
              États
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-sm)' }}>
              <Button variant="primary" disabled>
                Primary (Disabled)
              </Button>
              <Button variant="outline" disabled>
                Outline (Disabled)
              </Button>
              <Button variant="primary" style={{ boxShadow: '0 0 0 4px var(--color-brand-bg)' }}>
                Focused Style (Exemple)
              </Button>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-lg)',
              boxShadow: 'var(--color-shadow)',
            }}
          >
            <h3 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 'var(--spacing-md)' }}>
              Composant : Input
            </h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                gap: 'var(--spacing-lg)',
              }}
            >
              <div>
                <h4
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-text-muted)',
                    textTransform: 'uppercase',
                    marginBottom: 'var(--spacing-sm)',
                  }}
                >
                  Interactif
                </h4>
                <Input
                  label="Nom du Bien"
                  placeholder="Ex: Appartement 3 pièces..."
                  value={inputText}
                  onChange={handleInputChange}
                  error={inputError}
                />
              </div>

              <div>
                <h4
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-text-muted)',
                    textTransform: 'uppercase',
                    marginBottom: 'var(--spacing-sm)',
                  }}
                >
                  État : Erreur
                </h4>
                <Input
                  label="Adresse Email"
                  defaultValue="invalid-email-address"
                  error="L'adresse email saisie est incorrecte."
                />
              </div>

              <div>
                <h4
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-text-muted)',
                    textTransform: 'uppercase',
                    marginBottom: 'var(--spacing-sm)',
                  }}
                >
                  État : Désactivé (Disabled)
                </h4>
                <Input
                  label="Code Identifiant (Non modifiable)"
                  defaultValue="PROPR-9283-X"
                  disabled
                />
              </div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-lg)',
              boxShadow: 'var(--color-shadow)',
            }}
          >
            <h3 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 'var(--spacing-md)' }}>
              Composant : Card
            </h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                gap: 'var(--spacing-lg)',
              }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Standard Card Layout</CardTitle>
                  <span
                    style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}
                  >
                    Sous-titre explicatif
                  </span>
                </CardHeader>
                <CardBody>
                  Ce composant utilise les sous-composants `CardHeader`, `CardTitle`, `CardBody` et
                  `CardFooter` pour structurer le contenu de manière propre et thémée.
                </CardBody>
                <CardFooter>
                  <Button variant="ghost" size="sm">
                    Annuler
                  </Button>
                  <Button variant="primary" size="sm">
                    Confirmer
                  </Button>
                </CardFooter>
              </Card>

              <Card hoverable>
                <CardHeader>
                  <CardTitle>Interactive Hoverable Card</CardTitle>
                </CardHeader>
                <CardBody>
                  Cette carte dispose de la propriété `hoverable`. Elle est accessible au clavier
                  via tabulation et dispose d'effets visuels sur le survol (translation verticale et
                  accentuation d'ombre).
                </CardBody>
                <CardFooter>
                  <Button variant="secondary" size="sm">
                    En savoir plus →
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-lg)',
              boxShadow: 'var(--color-shadow)',
            }}
          >
            <h3 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 'var(--spacing-md)' }}>
              Composant : Modal
            </h3>
            <p
              style={{
                color: 'var(--color-text-secondary)',
                marginBottom: 'var(--spacing-md)',
                fontSize: 'var(--font-size-sm)',
              }}
            >
              La modale est totalement accessible au clavier : elle bloque le défilement arrière,
              capture le focus (focus trap) et se ferme en appuyant sur la touche <code>Échap</code>{' '}
              ou en cliquant sur l'arrière-plan.
            </p>
            <Button variant="primary" onClick={() => setIsModalOpen(true)}>
              🗔 Ouvrir la Modale Démo
            </Button>

            <Modal
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              title="Configuration de l'Alerte"
              footer={
                <>
                  <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                    Annuler
                  </Button>
                  <Button variant="primary" onClick={() => setIsModalOpen(false)}>
                    Enregistrer
                  </Button>
                </>
              }
            >
              <h4 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--spacing-sm)' }}>
                Alerte de rendement locatif
              </h4>
              <p style={{ marginBottom: 'var(--spacing-md)' }}>
                Voulez-vous activer les alertes automatiques lorsque le rendement brut calculé par
                l'IA descend sous le seuil critique de 3% ?
              </p>
              <Input label="Seuil d'alerte (%)" type="number" defaultValue="3.0" />
            </Modal>
          </div>
        </div>
      </section>

      {copiedText && (
        <div
          style={{
            position: 'fixed',
            bottom: 'var(--spacing-lg)',
            right: 'var(--spacing-lg)',
            backgroundColor: 'var(--color-text-primary)',
            color: 'var(--color-bg-card)',
            padding: 'var(--spacing-sm) var(--spacing-md)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--font-size-sm)',
            boxShadow: 'var(--color-shadow)',
            zIndex: 10000,
          }}
        >
          Copié : {copiedText}
        </div>
      )}
    </div>
  );
}
