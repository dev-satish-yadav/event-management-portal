import { useEffect, useState } from 'react';
import { APP_NAME } from '../constants';
import { useAuth } from '../context';
import { eventService } from '../services';
import { formatDateTime } from '../utils';
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  Header,
  ImageIcon,
  LogoutIcon,
  Modal,
  TrashIcon,
} from '../components/common';
import { EventGallery } from '../components/events';

function UserEventDetailPage({ eventId, onBack, onLogout, onUnauthorized }) {
  const { user, userToken } = useAuth();
  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteState, setDeleteState] = useState({
    isOpen: false,
    isDeleting: false,
    error: '',
  });

  useEffect(() => {
    let ignore = false;

    async function loadEvent() {
      setIsLoading(true);
      setError('');
      try {
        const response = await eventService.getForUserById(eventId, userToken);
        if (ignore) return;
        setEvent(response?.data || null);
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          onUnauthorized();
          return;
        }
        setError(
          err.status === 404
            ? 'This event could not be found or is no longer published.'
            : err.message || 'Failed to load event details.'
        );
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    loadEvent();
    return () => {
      ignore = true;
    };
  }, [eventId, userToken, onUnauthorized]);

  const handleConfirmDelete = async () => {
    setDeleteState((prev) => ({ ...prev, isDeleting: true, error: '' }));
    try {
      await eventService.removeForUser(event.id, userToken);
      setDeleteState({ isOpen: false, isDeleting: false, error: '' });
      onBack();
    } catch (err) {
      if (err.status === 401) {
        setDeleteState({ isOpen: false, isDeleting: false, error: '' });
        onUnauthorized();
        return;
      }
      setDeleteState((prev) => ({
        ...prev,
        isDeleting: false,
        error: err.message || 'Failed to delete event.',
      }));
    }
  };

  const isPublished =
    typeof event?.isPublished === 'boolean'
      ? event.isPublished
      : event?.publishAt
        ? new Date(event.publishAt).getTime() <= Date.now()
        : true;
  const photosCount = Array.isArray(event?.photos) ? event.photos.length : 0;
  const userInitial = (user?.name || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="user-portal-shell">
      <Header
        className="portal-header"
        action={
          <div className="portal-header__actions">
            <div className="portal-user-pill" title={user?.email || user?.name || ''}>
              <span className="portal-user-pill__avatar">{userInitial}</span>
              <span className="portal-user-pill__name">{user?.name || 'User'}</span>
            </div>
            <button type="button" className="portal-logout-btn" onClick={onLogout}>
              <LogoutIcon size={15} />
              <span>Logout</span>
            </button>
          </div>
        }
      />

      <main className="container detail-page-main">
        <div className="detail-page-topbar">
          <button type="button" className="btn btn--secondary btn--sm" onClick={onBack}>
            <ArrowLeftIcon size={15} />
            <span>Back to Events</span>
          </button>
          {event?.isOwner ? (
            <button
              type="button"
              className="btn btn--danger btn--sm"
              onClick={() => setDeleteState({ isOpen: true, isDeleting: false, error: '' })}
            >
              <TrashIcon size={15} />
              <span>Delete</span>
            </button>
          ) : null}
        </div>

        {isLoading ? (
          <div className="detail-page-state">Loading event details...</div>
        ) : error || !event ? (
          <div className="detail-page-state detail-page-state--empty">
            <CalendarIcon size={28} />
            <h2>Event unavailable</h2>
            <p>{error || 'Event not found.'}</p>
            <button type="button" className="btn btn--primary btn--sm" onClick={onBack}>
              Return to Events
            </button>
          </div>
        ) : (
          <div className="detail-page-grid">
            <article className="detail-page-card">
              <EventGallery
                key={event.id}
                title={event.title}
                photos={event.photos}
                emptyText="No photos available for this event"
              />

              <div className="detail-page-body">
                <div className="edm-title-row">
                  <div className="edm-badges">
                    <span className="edm-category-badge">{event.category}</span>
                    {!isPublished ? (
                      <span className="badge badge--warning">Waiting to Publish</span>
                    ) : null}
                  </div>
                  <h1 className="detail-page-title">{event.title}</h1>
                </div>

                <div className="edm-divider" />

                <div className="edm-about">
                  <h2 className="edm-section-label">About this event</h2>
                  <p className="edm-description">
                    {event.description || 'No description provided for this event.'}
                  </p>
                </div>
              </div>
            </article>

            <aside className="detail-page-sidebar">
              <div className="detail-info-card">
                <h2 className="detail-info-card__title">Event Information</h2>

                <div className="edm-meta-card">
                  <span className="edm-meta-card__icon">
                    <CalendarIcon size={16} />
                  </span>
                  <div>
                    <span className="edm-meta-card__label">Category</span>
                    <span className="edm-meta-card__value">{event.category}</span>
                  </div>
                </div>

                <div className="edm-meta-card">
                  <span className="edm-meta-card__icon">
                    <ClockIcon size={16} />
                  </span>
                  <div>
                    <span className="edm-meta-card__label">Published</span>
                    <span className="edm-meta-card__value">
                      {formatDateTime(event.publishAt)}
                    </span>
                  </div>
                </div>

                <div className="edm-meta-card">
                  <span className="edm-meta-card__icon">
                    <ImageIcon size={16} />
                  </span>
                  <div>
                    <span className="edm-meta-card__label">Photo Gallery</span>
                    <span className="edm-meta-card__value">
                      {photosCount} {photosCount === 1 ? 'Photo' : 'Photos'}
                    </span>
                  </div>
                </div>

                {photosCount > 1 ? (
                  <p className="detail-info-card__hint">
                    Tip: Use ← / → arrow keys to browse photos.
                  </p>
                ) : null}

                <button
                  type="button"
                  className="btn btn--secondary btn--full"
                  onClick={onBack}
                >
                  <ArrowLeftIcon size={15} />
                  <span>Browse all events</span>
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>

      <footer className="portal-footer">
        <div className="container portal-footer__inner">
          <span className="portal-footer__brand">
            <CalendarIcon size={14} />
            <span>{APP_NAME}</span>
          </span>
          <span>Published events &amp; photo galleries</span>
        </div>
      </footer>

      <Modal
        isOpen={deleteState.isOpen}
        onClose={
          deleteState.isDeleting
            ? () => {}
            : () => setDeleteState({ isOpen: false, isDeleting: false, error: '' })
        }
        title="Delete Event"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setDeleteState({ isOpen: false, isDeleting: false, error: '' })}
              disabled={deleteState.isDeleting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={handleConfirmDelete}
              disabled={deleteState.isDeleting}
            >
              {deleteState.isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </>
        }
      >
        {deleteState.error ? (
          <div className="alert alert--error" role="alert">
            {deleteState.error}
          </div>
        ) : null}
        <p className="confirm-text">
          Are you sure you want to delete <strong>{event?.title}</strong>?
        </p>
      </Modal>
    </div>
  );
}

export default UserEventDetailPage;
