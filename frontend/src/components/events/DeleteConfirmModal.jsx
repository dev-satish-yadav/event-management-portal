import { useState } from 'react';
import { Modal } from '../common';

function DeleteConfirmModal({ isOpen, event, isDeleting, error, onClose, onConfirm }) {
  const isAlreadyDeleted = Boolean(event?.deletedAt);
  const [deleteType, setDeleteType] = useState(isAlreadyDeleted ? 'permanent' : 'temporary');

  if (!event) return null;

  const activeType = isAlreadyDeleted ? 'permanent' : deleteType;
  const isPermanent = activeType === 'permanent';

  const confirmLabel = isDeleting
    ? isPermanent
      ? 'Deleting...'
      : 'Moving to Trash...'
    : isPermanent
      ? 'Delete Permanently'
      : 'Move to Trash';

  return (
    <Modal
      isOpen={isOpen}
      onClose={isDeleting ? () => {} : onClose}
      title={isAlreadyDeleted ? 'Delete Event Permanently' : 'Delete Event'}
      size="sm"
      footer={
        <>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${isPermanent ? 'btn--danger' : 'btn--warning'}`}
            onClick={() => onConfirm(activeType)}
            disabled={isDeleting}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      {error ? (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      ) : null}

      <p className="confirm-text">
        {isAlreadyDeleted ? (
          <>
            Permanently delete <strong>{event.title}</strong>? This removes the event
            and all uploaded photos and <strong>cannot be undone</strong>.
          </>
        ) : (
          <>
            Choose how you want to delete <strong>{event.title}</strong>:
          </>
        )}
      </p>

      {!isAlreadyDeleted ? (
        <div className="delete-options" role="radiogroup" aria-label="Delete option">
          <label
            className={`delete-option ${
              activeType === 'temporary' ? 'delete-option--active' : ''
            }`}
          >
            <input
              type="radio"
              name="delete-type"
              value="temporary"
              checked={activeType === 'temporary'}
              onChange={() => setDeleteType('temporary')}
              disabled={isDeleting}
            />
            <div>
              <div className="delete-option__title">Temporary delete (Move to Trash)</div>
              <div className="delete-option__desc">
                Hides this event from users and keeps uploaded photos safe. You can restore it anytime.
              </div>
            </div>
          </label>

          <label
            className={`delete-option delete-option--danger ${
              activeType === 'permanent' ? 'delete-option--active' : ''
            }`}
          >
            <input
              type="radio"
              name="delete-type"
              value="permanent"
              checked={activeType === 'permanent'}
              onChange={() => setDeleteType('permanent')}
              disabled={isDeleting}
            />
            <div>
              <div className="delete-option__title">Permanent delete</div>
              <div className="delete-option__desc">
                Permanently removes this event and deletes all uploaded photos. This cannot be undone.
              </div>
            </div>
          </label>
        </div>
      ) : null}
    </Modal>
  );
}

export default DeleteConfirmModal;
