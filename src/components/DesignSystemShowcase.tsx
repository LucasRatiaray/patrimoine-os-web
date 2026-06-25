import { useState } from 'react';

interface ColorToken {
  name: string;
  variable: string;
  lightValue: string;
  darkValue: string;
  category: string;
}

const colorTokens: ColorToken[] = [
  // Brand
  {
    name: 'Brand Primary',
    variable: '--color-brand',
    lightValue: '#4F46E5',
    darkValue: '#6366F1',
    category: 'Brand',
  },
  {
    name: 'Brand Hover',
    variable: '--color-brand-hover',
    lightValue: '#4338CA',
    darkValue: '#4F46E5',
    category: 'Brand',
  },
  {
    name: 'Brand Background',
    variable: '--color-brand-bg',
    lightValue: '#EEF2FF',
    darkValue: '#1E1B4B',
    category: 'Brand',
  },

  // States
  {
    name: 'Success (Libre/Payé)',
    variable: '--color-success',
    lightValue: '#10B981',
    darkValue: '#34D399',
    category: 'States',
  },
  {
    name: 'Success Bg',
    variable: '--color-success-bg',
    lightValue: '#ECFDF5',
    darkValue: '#064E3B',
    category: 'States',
  },
  {
    name: 'Warning (Visite/Retard)',
    variable: '--color-warning',
    lightValue: '#F59E0B',
    darkValue: '#FBBF24',
    category: 'States',
  },
  {
    name: 'Warning Bg',
    variable: '--color-warning-bg',
    lightValue: '#FEF3C7',
    darkValue: '#78350F',
    category: 'States',
  },
  {
    name: 'Danger (Impayé)',
    variable: '--color-danger',
    lightValue: '#EF4444',
    darkValue: '#F87171',
    category: 'States',
  },
  {
    name: 'Danger Bg',
    variable: '--color-danger-bg',
    lightValue: '#FEF2F2',
    darkValue: '#7F1D1D',
    category: 'States',
  },
  {
    name: 'Info',
    variable: '--color-info',
    lightValue: '#3B82F6',
    darkValue: '#60A5FA',
    category: 'States',
  },
  {
    name: 'Info Bg',
    variable: '--color-info-bg',
    lightValue: '#EFF6FF',
    darkValue: '#1E3A8A',
    category: 'States',
  },

  // Neutrals
  {
    name: 'Page Background',
    variable: '--color-bg-page',
    lightValue: '#F3F4F6',
    darkValue: '#0B0F19',
    category: 'Neutrals',
  },
  {
    name: 'Card Background',
    variable: '--color-bg-card',
    lightValue: '#FFFFFF',
    darkValue: '#151E2E',
    category: 'Neutrals',
  },
  {
    name: 'Sidebar Background',
    variable: '--color-bg-sidebar',
    lightValue: '#FFFFFF',
    darkValue: '#151E2E',
    category: 'Neutrals',
  },
  {
    name: 'Text Primary',
    variable: '--color-text-primary',
    lightValue: '#111827',
    darkValue: '#F9FAFB',
    category: 'Neutrals',
  },
  {
    name: 'Text Secondary',
    variable: '--color-text-secondary',
    lightValue: '#4B5563',
    darkValue: '#D1D5DB',
    category: 'Neutrals',
  },
  {
    name: 'Text Muted',
    variable: '--color-text-muted',
    lightValue: '#9CA3AF',
    darkValue: '#6B7280',
    category: 'Neutrals',
  },
  {
    name: 'Border',
    variable: '--color-border',
    lightValue: '#E5E7EB',
    darkValue: '#243049',
    category: 'Neutrals',
  },
];

export default function DesignSystemShowcase() {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div style={{ padding: 'var(--spacing-xl)', maxWidth: '1200px', margin: '0 auto' }}>
      <header
        style={{
          marginBottom: 'var(--spacing-2xl)',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: 'var(--spacing-md)',
        }}
      >
        <h1
          style={{
            marginBottom: 'var(--spacing-xs)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-sm)',
          }}
        >
          📐 Charte Graphique & Design Tokens
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-lg)' }}>
          Système de design unifié pour le projet <strong>Gestion des Biens</strong> (Thème Clair &
          Sombre).
        </p>
      </header>

      {/* 1. Couleurs */}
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
        {['Brand', 'States', 'Neutrals'].map((category) => (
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
                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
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
              zIndex: 1000,
            }}
          >
            Copié : {copiedText}
          </div>
        )}
      </section>

      {/* 2. Typographie */}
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
            <div>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                Texte Mute / Badge (xs - Medium)
              </span>
              <p
                style={{
                  margin: 0,
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--color-text-muted)',
                }}
              >
                Estimation de valeur • Calcul de rendement brut / net / net-net
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Espacements */}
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

      {/* 4. Composants Thémés (Exemples) */}
      <section style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <h2
          style={{
            borderLeft: '4px solid var(--color-brand)',
            paddingLeft: 'var(--spacing-sm)',
            marginBottom: 'var(--spacing-lg)',
          }}
        >
          4. Composants & États
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
          {/* Boutons */}
          <div
            style={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-lg)',
              boxShadow: 'var(--color-shadow)',
            }}
          >
            <h3 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--spacing-md)' }}>
              Boutons
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-sm)' }}>
              <button
                style={{
                  backgroundColor: 'var(--color-brand)',
                  color: 'white',
                  border: 'none',
                  padding: 'var(--spacing-sm) var(--spacing-md)',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 'var(--font-weight-medium)',
                  cursor: 'pointer',
                  transition: 'background-color var(--transition-fast)',
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = 'var(--color-brand-hover)')
                }
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--color-brand)')}
              >
                Nouveau bien (Brand)
              </button>

              <button
                style={{
                  backgroundColor: 'var(--color-bg-page)',
                  color: 'var(--color-text-primary)',
                  border: '1px solid var(--color-border)',
                  padding: 'var(--spacing-sm) var(--spacing-md)',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 'var(--font-weight-medium)',
                  cursor: 'pointer',
                  transition: 'background-color var(--transition-fast)',
                }}
              >
                Nouveau locataire (Secondaire)
              </button>

              <button
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--color-danger)',
                  border: '1px solid var(--color-danger)',
                  padding: 'var(--spacing-sm) var(--spacing-md)',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 'var(--font-weight-medium)',
                  cursor: 'pointer',
                  transition: 'background-color var(--transition-fast)',
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = 'var(--color-danger-bg)')
                }
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                Supprimer (Danger)
              </button>
            </div>
          </div>

          {/* Badges de Statuts */}
          <div
            style={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-lg)',
              boxShadow: 'var(--color-shadow)',
            }}
          >
            <h3 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--spacing-md)' }}>
              Badges de Statuts (Dynamiques)
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-sm)' }}>
              <span
                style={{
                  backgroundColor: 'var(--color-success-bg)',
                  color: 'var(--color-success)',
                  padding: 'var(--spacing-xs) var(--spacing-sm)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                }}
              >
                Libre
              </span>
              <span
                style={{
                  backgroundColor: 'var(--color-warning-bg)',
                  color: 'var(--color-warning)',
                  padding: 'var(--spacing-xs) var(--spacing-sm)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                }}
              >
                En visite
              </span>
              <span
                style={{
                  backgroundColor: 'var(--color-brand-bg)',
                  color: 'var(--color-brand)',
                  padding: 'var(--spacing-xs) var(--spacing-sm)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                }}
              >
                Loué
              </span>
              <span
                style={{
                  backgroundColor: 'var(--color-info-bg)',
                  color: 'var(--color-info)',
                  padding: 'var(--spacing-xs) var(--spacing-sm)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                }}
              >
                En vente
              </span>
              <span
                style={{
                  backgroundColor: 'var(--color-danger-bg)',
                  color: 'var(--color-danger)',
                  padding: 'var(--spacing-xs) var(--spacing-sm)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                }}
              >
                Vendu
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
