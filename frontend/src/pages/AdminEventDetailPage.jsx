import { useEffect, useState } from 'react';
import { useAuth } from '../context';
import { eventService } from '../services';
import { formatDateTime } from '../utils';
import {
  ArrowLeftIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  EditIcon,
  ExternalLinkIcon,
  ImageIcon,
  TrashIcon,
  UserIcon,
} from '../components/common';
import { DeleteConfirmModal, EventFormModal } from '../components/events';

function AdminEventDetailPage({ eventId, onBack, onUnauthorized }) {
  const { adminToken } = useAuth();
  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [deleteState, setDeleteState] = useState({
    isOpen: false,
    isDeleting: false,
    error: '',
  });

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  const photos = Array.isArray(event?.photos) ? event.photos : [];
  const photosCount = photos.length;

  useEffect(() => {
    if (photosCount <= 1) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === 0 ? photosCount - 1 : prev - 1));
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === photosCount - 1 ? 0 : prev + 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [photosCount]);

  const handleEditSubmit = async (formData) => {
    try {
      await eventService.update(event.id, formData, adminToken);
      setIsEditOpen(false);
      setActiveIndex(0);
      setToast('Event updated successfully.');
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

  const handleConfirmDelete = async () => {
    setDeleteState((prev) => ({ ...prev, isDeleting: true, error: '' }));
    try {
      await eventService.remove(event.id, adminToken);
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

  const safeIndex = activeIndex < photosCount ? activeIndex : 0;
  const activePhoto = photos[safeIndex];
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
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setIsEditOpen(true)}
            >
              <EditIcon size={15} />
              <span>Edit Event</span>
            </button>
            <button
              type="button"
              className="btn btn--danger btn--sm"
              onClick={() => setDeleteState({ isOpen: true, isDeleting: false, error: '' })}
            >
              <TrashIcon size={15} />
              <span>Delete</span>
            </button>
          </div>
        ) : null}
      </div>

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
            <div className="edm-hero detail-page-hero">
              {photosCount > 0 ? (
                <>
                  <img
                    src={activePhoto}
                    alt=""
                    aria-hidden="true"
                    className="edm-hero__backdrop"
                  />
                  <img
                    src={activePhoto}
                    alt={`${event.title} photo ${safeIndex + 1}`}
                    className="edm-hero__image"
                  />
                  <div className="edm-hero__scrim" />

                  {photosCount > 1 ? (
                    <>
                      <button
                        type="button"
                        className="edm-nav edm-nav--prev"
                        onClick={() =>
                          setActiveIndex((prev) =>
                            prev === 0 ? photosCount - 1 : prev - 1
                          )
                        }
                        aria-label="Previous photo"
                      >
                        <ChevronLeftIcon size={20} />
                      </button>
                      <button
                        type="button"
                        className="edm-nav edm-nav--next"
                        onClick={() =>
                          setActiveIndex((prev) =>
                            prev === photosCount - 1 ? 0 : prev + 1
                          )
                        }
                        aria-label="Next photo"
                      >
                        <ChevronRightIcon size={20} />
                      </button>
                    </>
                  ) : null}

                  <div className="edm-hero__bar">
                    {photosCount > 1 ? (
                      <span className="edm-pill">
                        <ImageIcon size={13} />
                        <span>
                          {safeIndex + 1} / {photosCount}
                        </span>
                      </span>
                    ) : (
                      <span />
                    )}
                    <a
                      href={activePhoto}
                      target="_blank"
                      rel="noreferrer"
                      className="edm-pill edm-pill--link"
                    >
                      <ExternalLinkIcon size={13} />
                      <span>Open full size</span>
                    </a>
                  </div>
                </>
              ) : (
                <div className="edm-hero__empty">
                  <span className="edm-hero__empty-icon">
                    <ImageIcon size={28} />
                  </span>
                  <span>No photos uploaded for this event</span>
                </div>
              )}
            </div>

            {photosCount > 1 ? (
              <div className="edm-thumbs-wrap">
                <div className="edm-thumbs">
                  {photos.map((src, index) => (
                    <button
                      key={`${src}-${index}`}
                      type="button"
                      className={`edm-thumb ${index === safeIndex ? 'edm-thumb--active' : ''}`}
                      onClick={() => setActiveIndex(index)}
                      aria-label={`View photo ${index + 1}`}
                    >
                      <img src={src} alt={`Thumbnail ${index + 1}`} />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="detail-page-body">
              <div className="edm-title-row">
                <div className="edm-badges">
                  <span className="edm-category-badge">{event.category}</span>
                  <span className={`badge ${event.isActive ? 'badge--success' : 'badge--muted'}`}>
                    {event.isActive ? 'Active' : 'Inactive'}
                  </span>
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

      {isEditOpen && event ? (
        <EventFormModal
          key={`edit-${event.id}-${reloadKey}`}
          isOpen
          mode="edit"
          event={event}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleEditSubmit}
        />
      ) : null}

      <DeleteConfirmModal
        isOpen={deleteState.isOpen}
        event={event}
        isDeleting={deleteState.isDeleting}
        error={deleteState.error}
        onClose={() => setDeleteState({ isOpen: false, isDeleting: false, error: '' })}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default AdminEventDetailPage;
