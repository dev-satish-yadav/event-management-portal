import { useCallback, useEffect, useState } from 'react';
import { ROUTES } from './constants';
import { AuthProvider, useAuth } from './context';
import { DashboardLayout } from './layouts';
import {
  AdminDashboardPage,
  AdminLoginPage,
  EventsPage,
  UserLoginPage,
} from './pages';

function normalizeRoute(hash) {
  if (Object.values(ROUTES).includes(hash)) {
    return hash;
  }
  return ROUTES.USER_LOGIN;
}

function AppRouter() {
  const { admin, isAdminAuthenticated, logoutAdmin } = useAuth();
  const [route, setRoute] = useState(() => normalizeRoute(window.location.hash));

  const navigate = useCallback((nextRoute) => {
    const normalized = normalizeRoute(nextRoute);
    if (window.location.hash !== normalized) {
      window.location.hash = normalized;
    }
    setRoute(normalized);
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(normalizeRoute(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleUnauthorized = useCallback(() => {
    logoutAdmin();
    navigate(ROUTES.ADMIN_LOGIN);
  }, [logoutAdmin, navigate]);

  const handleLogout = useCallback(() => {
    logoutAdmin();
    navigate(ROUTES.USER_LOGIN);
  }, [logoutAdmin, navigate]);

  const isAdminArea = route === ROUTES.ADMIN_DASHBOARD || route === ROUTES.ADMIN_EVENTS;

  if (route === ROUTES.ADMIN_LOGIN) {
    if (isAdminAuthenticated) {
      return (
        <DashboardLayout
          currentRoute={ROUTES.ADMIN_DASHBOARD}
          onNavigate={navigate}
          admin={admin}
          onLogout={handleLogout}
          pageTitle="Dashboard"
        >
          <AdminDashboardPage
            onGoToEvents={() => navigate(ROUTES.ADMIN_EVENTS)}
            onUnauthorized={handleUnauthorized}
          />
        </DashboardLayout>
      );
    }

    return (
      <AdminLoginPage
        onBackToUserLogin={() => navigate(ROUTES.USER_LOGIN)}
        onLoginSuccess={() => navigate(ROUTES.ADMIN_DASHBOARD)}
      />
    );
  }

  if (isAdminArea) {
    if (!isAdminAuthenticated) {
      return (
        <AdminLoginPage
          onBackToUserLogin={() => navigate(ROUTES.USER_LOGIN)}
          onLoginSuccess={() => navigate(route)}
        />
      );
    }

    const pageTitle = route === ROUTES.ADMIN_EVENTS ? 'Events' : 'Dashboard';

    return (
      <DashboardLayout
        currentRoute={route}
        onNavigate={navigate}
        admin={admin}
        onLogout={handleLogout}
        pageTitle={pageTitle}
      >
        {route === ROUTES.ADMIN_EVENTS ? (
          <EventsPage onUnauthorized={handleUnauthorized} />
        ) : (
          <AdminDashboardPage
            onGoToEvents={() => navigate(ROUTES.ADMIN_EVENTS)}
            onUnauthorized={handleUnauthorized}
          />
        )}
      </DashboardLayout>
    );
  }

  return (
    <UserLoginPage
      onOpenAdminLogin={() =>
        navigate(isAdminAuthenticated ? ROUTES.ADMIN_DASHBOARD : ROUTES.ADMIN_LOGIN)
      }
    />
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}

export default App;
