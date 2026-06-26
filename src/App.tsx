import { useState, useEffect } from 'react';
import DesignSystemShowcase from './components/DesignSystemShowcase';
import MainLayout from './components/layout/MainLayout';
import RegisterPage from './components/auth/RegisterPage';
import RegisterSuccessPage from './components/auth/RegisterSuccessPage';
import LoginPage from './components/auth/LoginPage';
import ForgotPasswordPage from './components/auth/ForgotPasswordPage';
import EmailVerificationPage from './components/auth/EmailVerificationPage';
import OwnerDashboard from './components/dashboard/owner/OwnerDashboard';
import PropertyList from './components/properties/PropertyList';
import TenantList from './components/tenants/TenantList';
import RentTracking from './components/rents/RentTracking';
import { useThemeStore } from './store/themeStore';
import { useAuthStore } from './store/authStore';

export default function App() {
  const { theme } = useThemeStore();
  const { user } = useAuthStore();

  const getInitialTab = ():
    | 'dashboard'
    | 'properties'
    | 'tenants'
    | 'rents'
    | 'design-system'
    | 'register'
    | 'register-success'
    | 'login'
    | 'forgot-password'
    | 'verify-email' => {
    if (typeof window === 'undefined') return 'login';
    const path = window.location.pathname;
    if (path === '/register') return 'register';
    if (path === '/register-success') return 'register-success';
    if (path === '/forgot-password') return 'forgot-password';
    if (path === '/verify-email') return 'verify-email';
    if (path === '/design-system') return 'design-system';
    if (path === '/properties') return 'properties';
    if (path === '/tenants') return 'tenants';
    if (path === '/rents') return 'rents';
    if (path === '/login') return 'login';
    return 'dashboard';
  };

  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'properties'
    | 'tenants'
    | 'rents'
    | 'design-system'
    | 'register'
    | 'register-success'
    | 'login'
    | 'forgot-password'
    | 'verify-email'
  >(getInitialTab);

  const [propertiesPresetFilter, setPropertiesPresetFilter] = useState<
    'all' | 'libre' | 'occupé' | 'travaux'
  >('all');

  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Protect pages / handle login & logout automatic redirects
  useEffect(() => {
    if (!user) {
      if (
        activeTab === 'dashboard' ||
        activeTab === 'properties' ||
        activeTab === 'tenants' ||
        activeTab === 'rents'
      ) {
        setActiveTab('login');
        if (window.location.pathname !== '/login') {
          window.history.pushState(null, '', '/login');
        }
      }
    } else {
      if (
        activeTab === 'login' ||
        activeTab === 'register' ||
        activeTab === 'register-success' ||
        activeTab === 'forgot-password'
      ) {
        setActiveTab('dashboard');
        if (window.location.pathname !== '/') {
          window.history.pushState(null, '', '/');
        }
      }
      // Note: verify-email is allowed for authenticated users (they may verify after login)
    }
  }, [user, activeTab]);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/register') {
        setActiveTab('register');
      } else if (path === '/register-success') {
        setActiveTab('register-success');
      } else if (path === '/forgot-password') {
        setActiveTab('forgot-password');
      } else if (path === '/verify-email') {
        setActiveTab('verify-email');
      } else if (path === '/design-system') {
        setActiveTab('design-system');
      } else if (path === '/properties') {
        setActiveTab('properties');
      } else if (path === '/tenants') {
        setActiveTab('tenants');
      } else if (path === '/rents') {
        setActiveTab('rents');
      } else if (path === '/login') {
        setActiveTab('login');
      } else {
        setActiveTab('dashboard');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleTabChange = (
    tab:
      | 'dashboard'
      | 'properties'
      | 'tenants'
      | 'rents'
      | 'design-system'
      | 'register'
      | 'register-success'
      | 'login'
      | 'forgot-password'
      | 'verify-email',
  ) => {
    setActiveTab(tab);
    const newPath = tab === 'dashboard' ? '/' : `/${tab}`;
    if (window.location.pathname !== newPath) {
      window.history.pushState(null, '', newPath);
    }
  };

  const renderTenantDashboard = () => {
    return (
      <div className="dashboard-container">
        {/* Header of the screen */}
        <div className="page-header">
          <div>
            <p className="page-header-subtitle" style={{ marginTop: 0 }}>
              Consultez vos baux, vos quittances et déclarez des incidents en temps réel.
            </p>
          </div>
          <div className="page-header-actions">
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
              💳 Payer mon loyer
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
              ✉️ Contacter le Bailleur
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
              title: 'Loyer mensuel',
              value: '€ 1 250',
              change: 'Charges comprises',
              color: 'var(--color-info)',
              bg: 'var(--color-info-bg)',
              icon: '🪙',
            },
            {
              title: 'Prochain paiement',
              value: '05 Juillet 2026',
              change: 'Prélèvement automatique',
              color: 'var(--color-success)',
              bg: 'var(--color-success-bg)',
              icon: '📅',
            },
            {
              title: 'Documents disponibles',
              value: '4 Quittances',
              change: 'Mise à jour le 01 Juin',
              color: 'var(--color-brand)',
              bg: 'var(--color-brand-bg)',
              icon: '📄',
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
        <div className="dashboard-split">
          {/* Sidebar Services */}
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
              Mes Services
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xs)' }}>
              {[
                { label: 'Loyer & Quittances', active: true, badge: 'Payé' },
                { label: 'Mon contrat de bail', active: false, badge: 'Actif' },
                { label: 'Mes documents', active: false, badge: '4' },
                { label: 'Déclarer un incident', active: false, badge: '0' },
              ].map((item, index) => (
                <button
                  key={index}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 'var(--spacing-sm)',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: item.active ? 'var(--color-brand-bg)' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: item.active ? 'var(--color-brand)' : 'var(--color-text-primary)',
                    transition: 'background-color var(--transition-fast)',
                  }}
                >
                  <span
                    style={{
                      fontWeight: 'var(--font-weight-medium)',
                      fontSize: 'var(--font-size-sm)',
                    }}
                  >
                    {item.label}
                  </span>
                  {item.badge && (
                    <span
                      style={{
                        backgroundColor: item.active ? 'var(--color-brand)' : 'var(--color-border)',
                        color: item.active ? 'white' : 'var(--color-text-secondary)',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 'var(--font-weight-bold)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Active Lease Mockup Card */}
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
            <div className="property-header">
              <div className="property-header-info">
                <div className="property-title-row">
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
                    Bail en cours
                  </span>
                </div>
                <span
                  style={{
                    color: 'var(--color-text-secondary)',
                    fontSize: 'var(--font-size-sm)',
                    marginTop: '4px',
                  }}
                >
                  📍 24 Rue de la République, 75011 Paris
                </span>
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
                marginTop: 'var(--spacing-md)',
              }}
            >
              {[
                { label: 'Date de début', value: '15 Mai 2024' },
                { label: 'Durée du bail', value: '3 ans (renouvelable)' },
                { label: 'Dépôt de garantie', value: '€ 1 250 (Payé)' },
                { label: 'Propriétaire bailleur', value: 'Jean Dupont' },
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
                      color: 'var(--color-text-primary)',
                      display: 'block',
                      marginTop: '4px',
                    }}
                  >
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>

            <h3 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--spacing-sm)' }}>
              Procédures & Maintenance
            </h3>
            <p
              style={{
                color: 'var(--color-text-secondary)',
                marginBottom: 'var(--spacing-md)',
              }}
            >
              Pour toute demande de réparation (électricité, plomberie ou menuiserie), veuillez
              passer par l'onglet de déclaration d'incidents. Votre bailleur sera notifié
              instantanément afin de mandater un technicien.
            </p>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminDashboard = () => {
    return (
      <div className="dashboard-container">
        {/* Header of the screen */}
        <div className="page-header">
          <div>
            <p className="page-header-subtitle" style={{ marginTop: 0 }}>
              Console d'administration globale du patrimoine et de la plateforme.
            </p>
          </div>
          <div className="page-header-actions">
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
              ⚙️ Configurer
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
              💾 Sauvegarde BDD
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
              title: 'Utilisateurs Actifs',
              value: '4 124',
              change: '+14% cette semaine',
              color: 'var(--color-success)',
              bg: 'var(--color-success-bg)',
              icon: '👥',
            },
            {
              title: 'Uptime Système',
              value: '99.98%',
              change: 'Tous les services opérationnels',
              color: 'var(--color-info)',
              bg: 'var(--color-info-bg)',
              icon: '⚡',
            },
            {
              title: 'Alertes Actives',
              value: '0',
              change: 'Aucune anomalie',
              color: 'var(--color-text-muted)',
              bg: 'var(--color-border)',
              icon: '🛡️',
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
        <div className="dashboard-split">
          {/* Sidebar Admin Modules */}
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
              Administration
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xs)' }}>
              {[
                { label: 'Utilisateurs & Droits', active: true, count: 4124 },
                { label: 'Logs Système', active: false, count: 18 },
                { label: 'Monitoring API', active: false, count: 0 },
                { label: 'Paramètres Généraux', active: false },
              ].map((item, index) => (
                <button
                  key={index}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 'var(--spacing-sm)',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: item.active ? 'var(--color-brand-bg)' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: item.active ? 'var(--color-brand)' : 'var(--color-text-primary)',
                    transition: 'background-color var(--transition-fast)',
                  }}
                >
                  <span
                    style={{
                      fontWeight: 'var(--font-weight-medium)',
                      fontSize: 'var(--font-size-sm)',
                    }}
                  >
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span
                      style={{
                        backgroundColor: item.active ? 'var(--color-brand)' : 'var(--color-border)',
                        color: item.active ? 'white' : 'var(--color-text-secondary)',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 'var(--font-weight-bold)',
                      }}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Admin Control Center Mockup Card */}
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
            <h2
              style={{
                margin: 0,
                fontSize: 'var(--font-size-xl)',
                marginBottom: 'var(--spacing-md)',
              }}
            >
              Statut des Services Plateforme
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
              {[
                {
                  name: 'Service Auth (Keycloak)',
                  status: 'Opérationnel',
                  color: 'var(--color-success)',
                },
                {
                  name: 'Base de données PostgreSQL',
                  status: 'Opérationnel',
                  color: 'var(--color-success)',
                },
                {
                  name: 'Serveur de fichiers S3',
                  status: 'Opérationnel',
                  color: 'var(--color-success)',
                },
                {
                  name: 'API Gateway',
                  status: 'Ralentissement (120ms)',
                  color: 'var(--color-warning)',
                },
              ].map((service, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: 'var(--spacing-sm)',
                    borderBottom: '1px solid var(--color-border)',
                  }}
                >
                  <span
                    style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-primary)' }}
                  >
                    {service.name}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-bold)',
                      color: service.color,
                    }}
                  >
                    {service.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <MainLayout activeTab={activeTab} onTabChange={handleTabChange}>
      {activeTab === 'design-system' ? (
        <DesignSystemShowcase />
      ) : activeTab === 'register' ? (
        <RegisterPage
          onNavigateToRegisterSuccess={(email) => {
            window.history.replaceState(
              null,
              '',
              `/register-success?email=${encodeURIComponent(email)}`,
            );
            setActiveTab('register-success');
          }}
        />
      ) : activeTab === 'register-success' ? (
        <RegisterSuccessPage onNavigateToLogin={() => handleTabChange('login')} />
      ) : activeTab === 'forgot-password' ? (
        <ForgotPasswordPage onNavigateToLogin={() => handleTabChange('login')} />
      ) : activeTab === 'verify-email' ? (
        <EmailVerificationPage onNavigateToLogin={() => handleTabChange('login')} />
      ) : activeTab === 'login' ? (
        <LoginPage
          onLoginSuccess={() => handleTabChange('dashboard')}
          onNavigateToRegister={() => handleTabChange('register')}
          onNavigateToForgotPassword={() => handleTabChange('forgot-password')}
        />
      ) : activeTab === 'properties' ? (
        <PropertyList
          presetStatus={propertiesPresetFilter}
          onClearPresetStatus={() => setPropertiesPresetFilter('all')}
          presetPropertyId={selectedPropertyId || undefined}
          onClearPresetPropertyId={() => setSelectedPropertyId(null)}
        />
      ) : activeTab === 'tenants' ? (
        <TenantList
          onNavigateToProperty={(propertyId) => {
            setSelectedPropertyId(propertyId);
            handleTabChange('properties');
          }}
        />
      ) : activeTab === 'rents' ? (
        <RentTracking />
      ) : user?.role === 'TENANT' ? (
        renderTenantDashboard()
      ) : user?.role === 'ADMIN' ? (
        renderAdminDashboard()
      ) : user?.role === 'OWNER' ? (
        <OwnerDashboard
          user={user}
          onNavigateToProperties={(preset) => {
            setPropertiesPresetFilter(preset);
            handleTabChange('properties');
          }}
        />
      ) : (
        <div className="dashboard-container">
          {/* Header of the screen */}
          <div className="page-header">
            <div>
              <p className="page-header-subtitle" style={{ marginTop: 0 }}>
                Gérez et suivez l'état de votre patrimoine immobilier.
              </p>
            </div>
            <div className="page-header-actions">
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
          <div className="dashboard-split">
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
              <div className="property-header">
                <div className="property-header-info">
                  <div className="property-title-row">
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
                      marginTop: '4px',
                    }}
                  >
                    📍 24 Rue de la République, 75011 Paris
                  </span>
                </div>
                <div className="property-header-actions">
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
                    estimé à <strong>3.6%</strong>. Alerte : Charges communes légèrement supérieures
                    à la moyenne du quartier.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
