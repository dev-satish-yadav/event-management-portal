import { useCallback, useEffect, useState } from 'react';
import { ROUTES } from './constants';
import { AuthProvider, useAuth } from './context';
import { DashboardLayout } from './layouts';
import {
  AdminDashboardPage,
  AdminEventDetailPage,
  AdminLoginPage,
  CategoriesPage,
  EventsPage,
  UserEventDetailPage,
  UserEventsPage,
  UserLoginPage,
  UsersPage,
} from './pages';

function normalizePathname(rawPath = '/') {
  if (!rawPath || rawPath === '/') return '/';
  const cleaned = rawPath.replace(/\/+$/, '');
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

function parseRoute(pathname) {
  const normalized = normalizePathname(pathname);

  const adminEventMatch = /^\/admin\/events\/(\d+)$/.exec(normalized);
  if (adminEventMatch) {
    return { route: '/admin/events/:id', eventId: adminEventMatch[1] };
  }

  const userEventMatch = /^\/events\/(\d+)$/.exec(normalized);
  if (userEventMatch) {
    return { route: '/events/:id', eventId: userEventMatch[1] };
  }

  if (Object.values(ROUTES).includes(normalized)) {
    return { route: normalized, eventId: null };
  }

  return { route: ROUTES.USER_LOGIN, eventId: null };
}

function AppRouter() {
  const {
    admin,
    isAdminAuthenticated,
    logoutAdmin,
    isUserAuthenticated,
    logoutUser,
  } = useAuth();
  const [locationState, setLocationState] = useState(() =>
    parseRoute(window.location.pathname)
  );

  const navigate = useCallback((nextPath) => {
    const parsed = parseRoute(nextPath);
    const targetPath = parsed.eventId ? normalizePathname(nextPath) : parsed.route;
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({}, '', targetPath);
    }
    setLocationState(parsed);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setLocationState(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleAdminUnauthorized = useCallback(() => {
    logoutAdmin();
    navigate(ROUTES.ADMIN_LOGIN);
  }, [logoutAdmin, navigate]);

  const handleAdminLogout = useCallback(() => {
    logoutAdmin();
    navigate(ROUTES.USER_LOGIN);
  }, [logoutAdmin, navigate]);

  const handleUserUnauthorized = useCallback(() => {
    logoutUser();
    navigate(ROUTES.USER_LOGIN);
  }, [logoutUser, navigate]);

  const handleUserLogout = useCallback(() => {
    logoutUser();
    navigate(ROUTES.USER_LOGIN);
  }, [logoutUser, navigate]);

  const { route, eventId } = locationState;
  const isAdminArea =
    route === ROUTES.ADMIN_DASHBOARD ||
    route === ROUTES.ADMIN_EVENTS ||
    route === '/admin/events/:id' ||
    route === ROUTES.ADMIN_CATEGORIES ||
    route === ROUTES.ADMIN_USERS;

  if (route === ROUTES.ADMIN_LOGIN) {
    if (isAdminAuthenticated) {
      return (
        <DashboardLayout
          currentRoute={ROUTES.ADMIN_DASHBOARD}
          onNavigate={navigate}
          admin={admin}
          onLogout={handleAdminLogout}
          pageTitle="Dashboard"
        >
          <AdminDashboardPage
            onGoToEvents={() => navigate(ROUTES.ADMIN_EVENTS)}
            onUnauthorized={handleAdminUnauthorized}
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
          onLoginSuccess={() =>
            navigate(eventId ? `/admin/events/${eventId}` : route)
          }
        />
      );
    }

    const activeNavRoute =
      route === '/admin/events/:id' ? ROUTES.ADMIN_EVENTS : route;
    const pageTitle =
      route === ROUTES.ADMIN_EVENTS
        ? 'Events'
        : route === '/admin/events/:id'
          ? 'Event Details'
          : route === ROUTES.ADMIN_CATEGORIES
            ? 'Categories'
            : route === ROUTES.ADMIN_USERS
              ? 'Users'
              : 'Dashboard';

    return (
      <DashboardLayout
        currentRoute={activeNavRoute}
        onNavigate={navigate}
        admin={admin}
        onLogout={handleAdminLogout}
        pageTitle={pageTitle}
      >
        {route === '/admin/events/:id' ? (
          <AdminEventDetailPage
            eventId={eventId}
            onBack={() => navigate(ROUTES.ADMIN_EVENTS)}
            onUnauthorized={handleAdminUnauthorized}
          />
        ) : route === ROUTES.ADMIN_EVENTS ? (
          <EventsPage
            onViewEvent={(id) => navigate(`/admin/events/${id}`)}
            onUnauthorized={handleAdminUnauthorized}
          />
        ) : route === ROUTES.ADMIN_CATEGORIES ? (
          <CategoriesPage onUnauthorized={handleAdminUnauthorized} />
        ) : route === ROUTES.ADMIN_USERS ? (
          <UsersPage onUnauthorized={handleAdminUnauthorized} />
        ) : (
          <AdminDashboardPage
            onGoToEvents={() => navigate(ROUTES.ADMIN_EVENTS)}
            onUnauthorized={handleAdminUnauthorized}
          />
        )}
      </DashboardLayout>
    );
  }

  if (route === ROUTES.USER_EVENTS || route === '/events/:id' || isUserAuthenticated) {
    if (!isUserAuthenticated) {
      return (
        <UserLoginPage
          key="login-required"
          initialMode="login"
          onModeChange={(nextMode) =>
            navigate(nextMode === 'register' ? ROUTES.USER_REGISTER : ROUTES.USER_LOGIN)
          }
          onOpenAdminLogin={() =>
            navigate(isAdminAuthenticated ? ROUTES.ADMIN_DASHBOARD : ROUTES.ADMIN_LOGIN)
          }
          onLoginSuccess={() =>
            navigate(eventId ? `/events/${eventId}` : ROUTES.USER_EVENTS)
          }
        />
      );
    }

    if (route === '/events/:id') {
      return (
        <UserEventDetailPage
          eventId={eventId}
          onBack={() => navigate(ROUTES.USER_EVENTS)}
          onLogout={handleUserLogout}
          onUnauthorized={handleUserUnauthorized}
        />
      );
    }

    return (
      <UserEventsPage
        onViewEvent={(id) => navigate(`/events/${id}`)}
        onLogout={handleUserLogout}
        onUnauthorized={handleUserUnauthorized}
      />
    );
  }

  const initialMode = route === ROUTES.USER_REGISTER ? 'register' : 'login';

  return (
    <UserLoginPage
      key={initialMode}
      initialMode={initialMode}
      onModeChange={(nextMode) =>
        navigate(nextMode === 'register' ? ROUTES.USER_REGISTER : ROUTES.USER_LOGIN)
      }
      onOpenAdminLogin={() =>
        navigate(isAdminAuthenticated ? ROUTES.ADMIN_DASHBOARD : ROUTES.ADMIN_LOGIN)
      }
      onLoginSuccess={() => navigate(ROUTES.USER_EVENTS)}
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
