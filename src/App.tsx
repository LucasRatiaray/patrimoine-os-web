import { useState, useEffect } from 'react';
import DesignSystemShowcase from './components/DesignSystemShowcase';
import { useThemeStore } from './store/themeStore';

export default function App() {
  const { theme, toggleTheme } = useThemeStore();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'design-system'>('dashboard');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--color-bg-page)',
        transition: 'background-color var(--transition-normal)',
      }}
    >
      {/* Top Header Navigation */}
      <nav
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 'var(--spacing-md) var(--spacing-xl)',
          backgroundColor: 'var(--color-bg-card)',
          borderBottom: '1px solid var(--color-border)',
          boxShadow: 'var(--color-shadow)',
          transition:
            'background-color var(--transition-normal), border-color var(--transition-normal)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
          <span style={{ fontSize: 'var(--font-size-2xl)' }}>🏢</span>
          <span
            style={{
              fontWeight: 'var(--font-weight-bold)',
              fontSize: 'var(--font-size-xl)',
              color: 'var(--color-text-primary)',
            }}
          >
            Gestion des Biens
          </span>
        </div>

        <div style={{ display: 'flex', gap: 'var(--spacing-sm)', alignItems: 'center' }}>
          <button
            onClick={() => setActiveTab('dashboard')}
            style={{
              backgroundColor: activeTab === 'dashboard' ? 'var(--color-brand-bg)' : 'transparent',
              color:
                activeTab === 'dashboard' ? 'var(--color-brand)' : 'var(--color-text-secondary)',
              border:
                activeTab === 'dashboard'
                  ? '1px solid var(--color-brand)'
                  : '1px solid transparent',
              padding: 'var(--spacing-sm) var(--spacing-md)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              fontWeight: 'var(--font-weight-semibold)',
              transition: 'all var(--transition-fast)',
            }}
          >
            📊 Tableau de Pilotage
          </button>

          <button
            onClick={() => setActiveTab('design-system')}
            style={{
              backgroundColor:
                activeTab === 'design-system' ? 'var(--color-brand-bg)' : 'transparent',
              color:
                activeTab === 'design-system'
                  ? 'var(--color-brand)'
                  : 'var(--color-text-secondary)',
              border:
                activeTab === 'design-system'
                  ? '1px solid var(--color-brand)'
                  : '1px solid transparent',
              padding: 'var(--spacing-sm) var(--spacing-md)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              fontWeight: 'var(--font-weight-semibold)',
              transition: 'all var(--transition-fast)',
            }}
          >
            📐 Charte Graphique
          </button>

          <div
            style={{
              height: '24px',
              width: '1px',
              backgroundColor: 'var(--color-border)',
              margin: '0 var(--spacing-sm)',
            }}
          />

          <button
            onClick={toggleTheme}
            style={{
              backgroundColor: 'var(--color-bg-page)',
              color: 'var(--color-text-primary)',
              border: '1px solid var(--color-border)',
              padding: 'var(--spacing-sm)',
              borderRadius: 'var(--radius-full)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '40px',
              height: '40px',
              fontSize: 'var(--font-size-lg)',
              transition: 'all var(--transition-fast)',
              boxShadow: 'var(--color-shadow)',
            }}
            title={theme === 'light' ? 'Activer Thème Sombre' : 'Activer Thème Clair'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main style={{ flex: 1, padding: 'var(--spacing-lg) 0' }}>
        {activeTab === 'design-system' ? (
          <DesignSystemShowcase />
        ) : (
          <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 var(--spacing-md)' }}>
            {/* Header of the screen */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--spacing-xl)',
              }}
            >
              <div>
                <h1 style={{ margin: 0, fontSize: 'var(--font-size-3xl)' }}>Tableau de Pilotage</h1>
                <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
                  Gérez et suivez l'état de votre patrimoine immobilier.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                <button
                  style={{
                    backgroundColor: 'var(--color-brand)',
                    color: 'white',
                    border: 'none',
                    padding: 'var(--spacing-sm) var(--spacing-md)',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 'var(--font-weight-semibold)',
                    cursor: 'pointer',
                  }}
                >
                  + Nouveau bien
                </button>
                <button
                  style={{
                    backgroundColor: 'var(--color-bg-card)',
                    color: 'var(--color-text-primary)',
                    border: '1px solid var(--color-border)',
                    padding: 'var(--spacing-sm) var(--spacing-md)',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 'var(--font-weight-semibold)',
                    cursor: 'pointer',
                  }}
                >
                  + Nouveau locataire
                </button>
              </div>
            </div>

            {/* Quick KPI Row */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 'var(--spacing-md)',
                marginBottom: 'var(--spacing-xl)',
              }}
            >
              {[
                {
                  title: 'Revenu mensuel',
                  value: '€ 124 680',
                  change: '+4.2% ce mois',
                  color: 'var(--color-info)',
                  bg: 'var(--color-info-bg)',
                  icon: '📈',
                },
                {
                  title: 'Taux d’occupation',
                  value: '86.4%',
                  change: '24 biens loués',
                  color: 'var(--color-success)',
                  bg: 'var(--color-success-bg)',
                  icon: '🏠',
                },
                {
                  title: 'Arriérés de loyers',
                  value: '€ 12 340',
                  change: '3 locataires en retard',
                  color: 'var(--color-danger)',
                  bg: 'var(--color-danger-bg)',
                  icon: '⚠️',
                },
              ].map((kpi, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: 'var(--color-bg-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-xl)',
                    padding: 'var(--spacing-lg)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    boxShadow: 'var(--color-shadow)',
                    transition: 'background-color var(--transition-normal)',
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--color-text-secondary)',
                        fontWeight: 'var(--font-weight-medium)',
                      }}
                    >
                      {kpi.title}
                    </span>
                    <h2
                      style={{
                        margin: 'var(--spacing-xs) 0',
                        fontSize: 'var(--font-size-3xl)',
                        color: 'var(--color-text-primary)',
                      }}
                    >
                      {kpi.value}
                    </h2>
                    <span
                      style={{
                        fontSize: 'var(--font-size-xs)',
                        color: kpi.color,
                        fontWeight: 'var(--font-weight-semibold)',
                      }}
                    >
                      {kpi.change}
                    </span>
                  </div>
                  <div
                    style={{
                      backgroundColor: kpi.bg,
                      width: '48px',
                      height: '48px',
                      borderRadius: 'var(--radius-lg)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                    }}
                  >
                    {kpi.icon}
                  </div>
                </div>
              ))}
            </div>

            {/* Layout Split */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '250px 1fr',
                gap: 'var(--spacing-lg)',
              }}
            >
              {/* Sidebar Filters */}
              <div
                style={{
                  backgroundColor: 'var(--color-bg-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-xl)',
                  padding: 'var(--spacing-md)',
                  boxShadow: 'var(--color-shadow)',
                  alignSelf: 'start',
                  transition: 'background-color var(--transition-normal)',
                }}
              >
                <h3
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-text-muted)',
                    textTransform: 'uppercase',
                    marginBottom: 'var(--spacing-md)',
                  }}
                >
                  Statuts des Biens
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xs)' }}>
                  {[
                    {
                      label: 'Libre',
                      count: 1242,
                      color: 'var(--color-success)',
                      bg: 'var(--color-success-bg)',
                    },
                    {
                      label: 'En visite',
                      count: 184,
                      color: 'var(--color-warning)',
                      bg: 'var(--color-warning-bg)',
                    },
                    {
                      label: 'Loué',
                      count: 2869,
                      color: 'var(--color-brand)',
                      bg: 'var(--color-brand-bg)',
                    },
                    {
                      label: 'En vente',
                      count: 128,
                      color: 'var(--color-info)',
                      bg: 'var(--color-info-bg)',
                    },
                    {
                      label: 'Vendu',
                      count: 59,
                      color: 'var(--color-text-muted)',
                      bg: 'var(--color-border)',
                    },
                  ].map((filter, index) => (
                    <button
                      key={index}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: 'var(--spacing-sm)',
                        border: 'none',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                        color: 'var(--color-text-primary)',
                        transition: 'background-color var(--transition-fast)',
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = 'var(--color-bg-page)')
                      }
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <span
                        style={{
                          fontWeight: 'var(--font-weight-medium)',
                          fontSize: 'var(--font-size-sm)',
                        }}
                      >
                        {filter.label}
                      </span>
                      <span
                        style={{
                          backgroundColor: filter.bg,
                          color: filter.color,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: 'var(--font-size-xs)',
                          fontWeight: 'var(--font-weight-bold)',
                        }}
                      >
                        {filter.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Property Details Mockup Card */}
              <div
                style={{
                  backgroundColor: 'var(--color-bg-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-xl)',
                  padding: 'var(--spacing-xl)',
                  boxShadow: 'var(--color-shadow)',
                  transition: 'background-color var(--transition-normal)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: 'var(--spacing-lg)',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        gap: 'var(--spacing-sm)',
                        alignItems: 'center',
                        marginBottom: 'var(--spacing-xs)',
                      }}
                    >
                      <h2 style={{ margin: 0, fontSize: 'var(--font-size-2xl)' }}>
                        Appartement 3 pièces – 72 m²
                      </h2>
                      <span
                        style={{
                          backgroundColor: 'var(--color-success-bg)',
                          color: 'var(--color-success)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: 'var(--font-size-xs)',
                          fontWeight: 'var(--font-weight-bold)',
                        }}
                      >
                        Libre
                      </span>
                    </div>
                    <span
                      style={{
                        color: 'var(--color-text-secondary)',
                        fontSize: 'var(--font-size-sm)',
                      }}
                    >
                      📍 24 Rue de la République, 75011 Paris
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--spacing-xs)' }}>
                    <button
                      style={{
                        backgroundColor: 'var(--color-brand)',
                        color: 'white',
                        border: 'none',
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: 'var(--font-weight-semibold)',
                        cursor: 'pointer',
                      }}
                    >
                      Modifier
                    </button>
                    <button
                      style={{
                        backgroundColor: 'transparent',
                        color: 'var(--color-text-secondary)',
                        border: '1px solid var(--color-border)',
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: 'var(--font-weight-semibold)',
                        cursor: 'pointer',
                      }}
                    >
                      Ajouter doc
                    </button>
                  </div>
                </div>

                {/* Specs Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: 'var(--spacing-md)',
                    borderTop: '1px solid var(--color-border)',
                    borderBottom: '1px solid var(--color-border)',
                    padding: 'var(--spacing-md) 0',
                    marginBottom: 'var(--spacing-lg)',
                  }}
                >
                  {[
                    { label: 'Loyer mensuel', value: '€ 1 250' },
                    { label: 'Charges', value: '€ 120 / mois' },
                    { label: 'Dépôt de garantie', value: '€ 1 250' },
                    {
                      label: 'DPE énergétique',
                      value: 'Classe C (124 kWh/m².an)',
                      highlightColor: 'var(--color-success)',
                    },
                  ].map((spec, i) => (
                    <div key={i}>
                      <span
                        style={{
                          fontSize: 'var(--font-size-xs)',
                          color: 'var(--color-text-muted)',
                          display: 'block',
                          textTransform: 'uppercase',
                        }}
                      >
                        {spec.label}
                      </span>
                      <span
                        style={{
                          fontSize: 'var(--font-size-lg)',
                          fontWeight: 'var(--font-weight-semibold)',
                          color: spec.highlightColor || 'var(--color-text-primary)',
                          display: 'block',
                          marginTop: '4px',
                        }}
                      >
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Overview Text */}
                <h3 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--spacing-sm)' }}>
                  Aperçu & Travaux
                </h3>
                <p
                  style={{
                    color: 'var(--color-text-secondary)',
                    marginBottom: 'var(--spacing-md)',
                  }}
                >
                  Appartement très lumineux situé en plein cœur du 11ème arrondissement. Cuisine
                  équipée rénovée en 2021. Remplacement de la chaudière prévu pour Q4 2026.
                  Diagnostics techniques à jour (absence d'amiante, installations électriques
                  conformes).
                </p>

                {/* AI advisor alert widget */}
                <div
                  style={{
                    backgroundColor: 'var(--color-brand-bg)',
                    border: '1px solid var(--color-brand)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 'var(--spacing-md)',
                    display: 'flex',
                    gap: 'var(--spacing-md)',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ fontSize: '32px' }}>🤖</div>
                  <div>
                    <h4
                      style={{
                        margin: 0,
                        fontSize: 'var(--font-size-base)',
                        color: 'var(--color-brand)',
                      }}
                    >
                      Patrimoine Advisor (IA)
                    </h4>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--color-text-secondary)',
                      }}
                    >
                      Estimation de valeur actuelle : <strong>€ 360 000</strong>. Rendement brut
                      estimé à <strong>3.6%</strong>. Alerte : Charges communes légèrement
                      supérieures à la moyenne du quartier.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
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
          fontSize: 'var(--font-size-xs)',
          color: 'var(--color-text-muted)',
          transition:
            'background-color var(--transition-normal), border-color var(--transition-normal)',
        }}
      >
        <span>Gestion des Biens © 2026</span>
        <span>Version 1.0.0 • Intégrations Twilio, DocuSign, Yousign, Leaflet ready</span>
      </footer>
    </div>
  );
}
