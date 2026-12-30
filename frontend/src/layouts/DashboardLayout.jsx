import { useState } from 'react';
import { APP_NAME, ROUTES } from '../constants';
import {
  CalendarIcon,
  CloseIcon,
  DashboardIcon,
  FolderTreeIcon,
  LogoutIcon,
  MenuIcon,
  UsersIcon,
} from '../components/common';

const NAV_ITEMS = [
  { route: ROUTES.ADMIN_DASHBOARD, label: 'Dashboard', icon: DashboardIcon },
  { route: ROUTES.ADMIN_EVENTS, label: 'Events', icon: CalendarIcon },
  { route: ROUTES.ADMIN_CATEGORIES, label: 'Categories', icon: FolderTreeIcon },
  { route: ROUTES.ADMIN_USERS, label: 'Users', icon: UsersIcon },
];

function DashboardLayout({ currentRoute, onNavigate, admin, onLogout, pageTitle, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSelectNav = (route) => {
    setSidebarOpen(false);
    onNavigate(route);
  };

  return (
    <div className="dashboard-shell">
      {sidebarOpen ? (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__header">
          <div className="site-header__brand">
            <span className="brand-mark brand-mark--light">
              <CalendarIcon size={16} />
            </span>
            <span className="sidebar__brand-text">{APP_NAME}</span>
          </div>
          <button
            type="button"
            className="icon-btn sidebar__close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Admin menu">
          <p className="sidebar__section-label">Menu</p>
          {NAV_ITEMS.map(({ route, label, icon: Icon }) => {
            const isActive = currentRoute === route;
            return (
              <button
                key={route}
                type="button"
                className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                onClick={() => handleSelectNav(route)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__user">
            <div className="sidebar__avatar">
              {(admin?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="sidebar__user-meta">
              <div className="sidebar__user-name">{admin?.name || 'Admin'}</div>
              <div className="sidebar__user-role">{admin?.role || 'admin'}</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar__logout-btn"
            onClick={onLogout}
          >
            <LogoutIcon size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="dashboard-main-wrap">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar__left">
            <button
              type="button"
              className="icon-btn dashboard-topbar__menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <MenuIcon size={20} />
            </button>
            <h1 className="dashboard-topbar__title">{pageTitle}</h1>
          </div>
        </header>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}

export default DashboardLayout;
