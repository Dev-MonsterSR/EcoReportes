import React, { useState, useEffect } from 'react';
import { getStoredUser, removeAuthToken } from './api/client';
import { Navbar } from './components/Navbar';
import { Login } from './pages/Login';
import { LandingPage } from './pages/LandingPage';
import { SuperAdminDashboard } from './pages/superadmin/SuperAdminDashboard';
import { MunicipalityDashboard } from './pages/municipality/MunicipalityDashboard';
import { Sparkles } from 'lucide-react';

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [initializing, setInitializing] = useState(true);

  // Vista pública: 'landing' (por defecto) o 'login' si el usuario hizo clic en "¿Estás afiliado?"
  const [publicView, setPublicView] = useState<'landing' | 'login'>(() => {
    if (
      typeof window !== 'undefined' &&
      (window.location.hash === '#login' || window.location.pathname === '/login')
    ) {
      return 'login';
    }
    return 'landing';
  });

  useEffect(() => {
    const user = getStoredUser();
    if (user) {
      setCurrentUser(user);
    }
    setInitializing(false);

    // Escuchar hashchange para navegación directa e historial del navegador
    const handleHashChange = () => {
      if (window.location.hash === '#login') {
        setPublicView('login');
      } else if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#inicio') {
        setPublicView('landing');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleLoginSuccess = (user: any) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    removeAuthToken();
    setCurrentUser(null);
    setPublicView('landing');
    if (window.location.hash === '#login') {
      window.location.hash = '';
    }
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="font-bold text-emerald-900">Iniciando EcoReportes...</div>
        </div>
      </div>
    );
  }

  // Si no está autenticado, mostramos la Landing Page por defecto
  if (!currentUser) {
    if (publicView === 'login') {
      return (
        <Login
          onLoginSuccess={handleLoginSuccess}
          onBackToLanding={() => {
            setPublicView('landing');
            if (window.location.hash === '#login') {
              window.location.hash = '';
            }
          }}
        />
      );
    }

    return (
      <LandingPage
        onGoToLogin={() => {
          setPublicView('login');
          window.location.hash = '#login';
        }}
      />
    );
  }

  // Usuario autenticado (SUPER_ADMIN o MUNICIPALIDAD)
  return (
    <div className="app-shell min-h-screen flex flex-col font-sans">
      <Navbar user={currentUser} onLogout={handleLogout} />

      <main className="dashboard-main flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        {currentUser.role === 'SUPER_ADMIN' ? (
          <SuperAdminDashboard user={currentUser} />
        ) : (
          <MunicipalityDashboard user={currentUser} />
        )}
      </main>

      <footer className="bg-white border-t border-gray-200 py-6 mt-12 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-semibold text-emerald-800">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            EcoReportes SaaS B2G Perú &copy; 2026 • PostGIS SRID 4326
          </div>
          <div>
            100% Cobertura de Trujillo, La Libertad y las 24 Regiones del Perú
          </div>
          <div className="flex items-center gap-4 text-gray-400">
            <span>Anti-fraude &lt;50m</span>
            <span>Swagger /docs</span>
            <span>Port 3006</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
