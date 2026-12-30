import { useEffect, useState } from 'react';
import { useAuth } from '../context';
import { eventService } from '../services';
import { formatDateTime } from '../utils';
import { CalendarIcon, PlusIcon, ImageIcon } from '../components/common';

function AdminDashboardPage({ onGoToEvents, onUnauthorized }) {
  const { admin, adminToken } = useAuth();
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [recentEvents, setRecentEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadSummary() {
      setIsLoading(true);
      setError('');
      try {
        const [allRes, activeRes] = await Promise.all([
          eventService.list({ page: 1, limit: 5, sort: 'createdAt', sort_type: 'desc' }, adminToken),
          eventService.list({ page: 1, limit: 1, isActive: 'true' }, adminToken),
        ]);

        if (ignore) return;

        const total = allRes.total_count || 0;
        const active = activeRes.total_count || 0;
        setStats({ total, active, inactive: Math.max(0, total - active) });
        setRecentEvents(Array.isArray(allRes.data) ? allRes.data : []);
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          onUnauthorized();
          return;
        }
        setError(err.message || 'Unable to load dashboard summary.');
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    loadSummary();
    return () => {
      ignore = true;
    };
  }, [adminToken, onUnauthorized]);

  return (
    <div className="page-stack">
      <section className="welcome-banner">
        <div>
          <h2>Welcome back, {admin?.name || 'Admin'}</h2>
          <p>Manage your portal events, photos, and publish schedules from the Events menu.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={onGoToEvents}>
          <PlusIcon size={16} />
          <span>Manage Events</span>
        </button>
      </section>

      {error ? (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      ) : null}

      <section className="stats-grid">
        <article className="stat-card">
          <span className="stat-card__label">Total Events</span>
          <strong className="stat-card__value">{isLoading ? '—' : stats.total}</strong>
        </article>
        <article className="stat-card">
          <span className="stat-card__label">Active Events</span>
          <strong className="stat-card__value stat-card__value--success">
            {isLoading ? '—' : stats.active}
          </strong>
        </article>
        <article className="stat-card">
          <span className="stat-card__label">Inactive Events</span>
          <strong className="stat-card__value stat-card__value--muted">
            {isLoading ? '—' : stats.inactive}
          </strong>
        </article>
      </section>

      <section className="panel-card">
        <div className="panel-card__header">
          <h3>Recent Events</h3>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onGoToEvents}>
            View all
          </button>
        </div>

        {isLoading ? (
          <p className="panel-empty">Loading recent events...</p>
        ) : recentEvents.length === 0 ? (
          <div className="panel-empty">
            <CalendarIcon size={24} />
            <p>No events created yet.</p>
            <button type="button" className="btn btn--secondary btn--sm" onClick={onGoToEvents}>
              Create your first event
            </button>
          </div>
        ) : (
          <div className="recent-list">
            {recentEvents.map((ev) => {
              const firstPhoto = Array.isArray(ev.photos) ? ev.photos[0] : null;
              return (
                <div className="recent-item" key={ev.id}>
                  <div className="event-thumb">
                    {firstPhoto ? (
                      <img src={firstPhoto} alt={ev.title} />
                    ) : (
                      <ImageIcon size={16} />
                    )}
                  </div>
                  <div className="recent-item__body">
                    <div className="recent-item__title">{ev.title}</div>
                    <div className="recent-item__meta">
                      {ev.category} · {formatDateTime(ev.publishAt)}
                    </div>
                  </div>
                  <span className={`badge ${ev.isActive ? 'badge--success' : 'badge--muted'}`}>
                    {ev.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminDashboardPage;
