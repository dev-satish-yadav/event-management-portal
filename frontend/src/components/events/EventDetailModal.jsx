import { Modal, ImageIcon } from '../common';
import { formatDateTime } from '../../utils';

function EventDetailModal({ isOpen, event, onClose, onEdit }) {
  if (!event) return null;

  const photos = Array.isArray(event.photos) ? event.photos : [];
  const creatorName = event.adminCreator?.name || event.creator?.name || '—';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={event.title}
      size="lg"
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
            Edit Event
          </button>
        </>
      }
    >
      <div className="detail-grid">
        <div className="detail-meta">
          <div className="detail-meta__item">
            <span className="detail-label">Category</span>
            <span className="badge badge--neutral">{event.category}</span>
          </div>
          <div className="detail-meta__item">
            <span className="detail-label">Status</span>
            <span className={`badge ${event.isActive ? 'badge--success' : 'badge--muted'}`}>
              {event.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="detail-meta__item">
            <span className="detail-label">Publish Date &amp; Time</span>
            <span>{formatDateTime(event.publishAt)}</span>
          </div>
          <div className="detail-meta__item">
            <span className="detail-label">Created By</span>
            <span>{creatorName}</span>
          </div>
        </div>

        <div className="detail-block">
          <h3 className="detail-label">Description</h3>
          <p className="detail-description">
            {event.description || 'No description provided.'}
          </p>
        </div>

        <div className="detail-block">
          <h3 className="detail-label">Photos ({photos.length})</h3>
          {photos.length > 0 ? (
            <div className="detail-gallery">
              {photos.map((src, index) => (
                <a
                  key={`${src}-${index}`}
                  href={src}
                  target="_blank"
                  rel="noreferrer"
                  className="detail-gallery__item"
                >
                  <img src={src} alt={`${event.title} photo ${index + 1}`} />
                </a>
              ))}
            </div>
          ) : (
            <div className="empty-inline">
              <ImageIcon size={18} />
              <span>No photos uploaded for this event.</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default EventDetailModal;
