import { Modal } from '../common';

function DeleteConfirmModal({ isOpen, event, isDeleting, error, onClose, onConfirm }) {
  if (!event) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isDeleting ? () => {} : onClose}
      title="Delete Event"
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
            className="btn btn--danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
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
        Are you sure you want to delete <strong>{event.title}</strong>? This action
        will permanently remove the event and any uploaded photos.
      </p>
    </Modal>
  );
}

export default DeleteConfirmModal;
