import { useEffect, useState } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  EditIcon,
  ExternalLinkIcon,
  ImageIcon,
  Modal,
  UserIcon,
} from '../common';
import { formatDateTime } from '../../utils';

function EventDetailModal({ isOpen, event, onClose, onEdit }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const photos = Array.isArray(event?.photos) ? event.photos : [];
  const photosCount = photos.length;

  useEffect(() => {
    if (!isOpen || photosCount <= 1) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === 0 ? photosCount - 1 : prev - 1));
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === photosCount - 1 ? 0 : prev + 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, photosCount]);

  if (!event) return null;

  const safeIndex = activeIndex < photosCount ? activeIndex : 0;
  const activePhoto = photos[safeIndex];
  const creatorName = event.adminCreator?.name || event.creator?.name || '—';

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? photosCount - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === photosCount - 1 ? 0 : prev + 1));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={event.title}
      ariaLabel={event.title}
      size="lg"
      hideHeader
      className="edm-modal"
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              onClose();
              onEdit(event);
            }}
          >
            <EditIcon size={15} />
            <span>Edit Event</span>
          </button>
        </>
      }
    >
      <div className="edm-hero">
        <button
          type="button"
          className="edm-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <CloseIcon size={18} />
        </button>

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
                  onClick={handlePrev}
                  aria-label="Previous photo"
                >
                  <ChevronLeftIcon size={20} />
                </button>
                <button
                  type="button"
                  className="edm-nav edm-nav--next"
                  onClick={handleNext}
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
                title="Open full size"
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

      <div className="edm-content">
        <div className="edm-title-row">
          <div className="edm-badges">
            <span className="edm-category-badge">{event.category}</span>
            <span className={`badge ${event.isActive ? 'badge--success' : 'badge--muted'}`}>
              {event.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <h2 className="edm-title">{event.title}</h2>
        </div>

        <div className="edm-meta-grid edm-meta-grid--three">
          <div className="edm-meta-card">
            <span className="edm-meta-card__icon">
              <ClockIcon size={16} />
            </span>
            <div>
              <span className="edm-meta-card__label">Publish Date &amp; Time</span>
              <span className="edm-meta-card__value">{formatDateTime(event.publishAt)}</span>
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
        </div>

        <div className="edm-divider" />

        <div className="edm-about">
          <h3 className="edm-section-label">Description</h3>
          <p className="edm-description">
            {event.description || 'No description provided.'}
          </p>
        </div>
      </div>
    </Modal>
  );
}

export default EventDetailModal;
