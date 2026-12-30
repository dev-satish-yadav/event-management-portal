import { useEffect, useState } from 'react';
import { useAuth } from '../context';
import { useToast } from '../hooks';
import { eventService } from '../services';
import { formatDateTime } from '../utils';
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  EditIcon,
  ImageIcon,
  RotateCcwIcon,
  TrashIcon,
  UserIcon,
} from '../components/common';
import {
  DeleteConfirmModal,
  EventFormModal,
  EventGallery,
} from '../components/events';

function AdminEventDetailPage({ eventId, onBack, onUnauthorized }) {
  const { adminToken } = useAuth();
  const { toast, showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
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
        const response = await eventService.getById(eventId, adminToken);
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
            ? 'This event could not be found.'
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
  }, [eventId, adminToken, reloadKey, onUnauthorized]);

  const handleEditSubmit = async (formData) => {
    try {
      await eventService.update(event.id, formData, adminToken);
      setIsEditOpen(false);
      showToast('Event updated successfully.');
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      if (err.status === 401) {
        setIsEditOpen(false);
        onUnauthorized();
        return;
      }
      throw err;
    }
  };

  const handleRestore = async () => {
    setIsRestoring(true);
    try {
      await eventService.restore(event.id, adminToken);
      showToast('Event restored successfully.');
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || 'Failed to restore event.');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleConfirmDelete = async (deleteType) => {
    setDeleteState((prev) => ({ ...prev, isDeleting: true, error: '' }));
    try {
      await eventService.remove(event.id, adminToken, deleteType);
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

  const isDeleted = Boolean(event?.deletedAt);
  const isPublished =
    typeof event?.isPublished === 'boolean'
      ? event.isPublished
      : event?.publishAt
        ? new Date(event.publishAt).getTime() <= Date.now()
        : false;
  const photosCount = Array.isArray(event?.photos) ? event.photos.length : 0;
  const creatorName = event?.adminCreator?.name || event?.creator?.name || '—';

  return (
    <div className="page-stack">
      {toast ? (
        <div className="toast-banner" role="status">
          {toast}
        </div>
      ) : null}

      <div className="detail-page-topbar">
        <button type="button" className="btn btn--secondary btn--sm" onClick={onBack}>
          <ArrowLeftIcon size={15} />
          <span>Back to Events</span>
        </button>

        {event ? (
          <div className="detail-page-topbar__actions">
            {isDeleted ? (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={handleRestore}
                disabled={isRestoring}
              >
                <RotateCcwIcon size={15} />
                <span>{isRestoring ? 'Restoring...' : 'Restore'}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setIsEditOpen(true)}
              >
                <EditIcon size={15} />
                <span>Edit Event</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn--danger btn--sm"
              onClick={() => setDeleteState({ isOpen: true, isDeleting: false, error: '' })}
            >
              <TrashIcon size={15} />
              <span>{isDeleted ? 'Delete Permanently' : 'Delete'}</span>
            </button>
          </div>
        ) : null}
      </div>

      {isDeleted ? (
        <div className="trash-banner" role="status">
          <span>
            This event is in <strong>Trash</strong> (temporarily deleted on{' '}
            {formatDateTime(event.deletedAt)}). Users cannot see it.
          </span>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleRestore}
            disabled={isRestoring}
          >
            <RotateCcwIcon size={14} />
            <span>{isRestoring ? 'Restoring...' : 'Restore Event'}</span>
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="detail-page-state">Loading event details...</div>
      ) : error || !event ? (
        <div className="detail-page-state detail-page-state--empty">
          <CalendarIcon size={28} />
          <h2>Event not found</h2>
          <p>{error || 'This event may have been deleted.'}</p>
          <button type="button" className="btn btn--primary btn--sm" onClick={onBack}>
            Back to Events
          </button>
        </div>
      ) : (
        <div className="detail-page-grid detail-page-grid--admin">
          <article className="detail-page-card">
            <EventGallery
              key={`${event.id}-${reloadKey}`}
              title={event.title}
              photos={event.photos}
              emptyText="No photos uploaded for this event"
            />

            <div className="detail-page-body">
              <div className="edm-title-row">
                <div className="edm-badges">
                  <span className="edm-category-badge">{event.category}</span>
                  {isDeleted ? (
                    <span className="badge badge--danger">Deleted</span>
                  ) : (
                    <>
                      <span className={`badge ${isPublished ? 'badge--info' : 'badge--warning'}`}>
                        {isPublished ? 'Published' : 'Waiting'}
                      </span>
                      <span className={`badge ${event.isActive ? 'badge--success' : 'badge--muted'}`}>
                        {event.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="detail-page-title">{event.title}</h2>
              </div>

              <div className="edm-divider" />

              <div className="edm-about">
                <h3 className="edm-section-label">Description</h3>
                <p className="edm-description">
                  {event.description || 'No description provided.'}
                </p>
              </div>
            </div>
          </article>

          <aside className="detail-page-sidebar">
            <div className="detail-info-card">
              <h3 className="detail-info-card__title">Event Information</h3>

              <div className="edm-meta-card">
                <span className="edm-meta-card__icon">
                  <ClockIcon size={16} />
                </span>
                <div>
                  <span className="edm-meta-card__label">Publish Date &amp; Time</span>
                  <span className="edm-meta-card__value">
                    {formatDateTime(event.publishAt)}
                  </span>
                </div>
              </div>

              <div className="edm-meta-card">
                <span className="edm-meta-card__icon">
                  <UserIcon size={16} />
                </span>
                <div>
                  <span className="edm-meta-card__label">Created By</span>
                  <span className="edm-meta-card__value">{creatorName}</span>
                </div>
              </div>

              <div className="edm-meta-card">
                <span className="edm-meta-card__icon">
                  <ImageIcon size={16} />
                </span>
                <div>
                  <span className="edm-meta-card__label">Gallery</span>
                  <span className="edm-meta-card__value">
                    {photosCount} {photosCount === 1 ? 'Photo' : 'Photos'}
                  </span>
                </div>
              </div>

              <div className="edm-meta-card">
                <span className="edm-meta-card__icon">
                  <CalendarIcon size={16} />
                </span>
                <div>
                  <span className="edm-meta-card__label">Last Updated</span>
                  <span className="edm-meta-card__value">
                    {formatDateTime(event.updatedAt)}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {isEditOpen && event && !isDeleted ? (
        <EventFormModal
          key={`edit-${event.id}-${reloadKey}`}
          isOpen
          mode="edit"
          event={event}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleEditSubmit}
        />
      ) : null}

      {deleteState.isOpen && event ? (
        <DeleteConfirmModal
          key={`delete-${event.id}-${event.deletedAt || 'active'}`}
          isOpen
          event={event}
          isDeleting={deleteState.isDeleting}
          error={deleteState.error}
          onClose={() => setDeleteState({ isOpen: false, isDeleting: false, error: '' })}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

export default AdminEventDetailPage;
