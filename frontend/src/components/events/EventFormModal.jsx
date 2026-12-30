import { useEffect, useRef, useState } from 'react';
import { Modal, CloseIcon, UploadIcon } from '../common';
import { EVENT_CATEGORIES } from '../../constants';
import { toDateTimeLocalValue, toIsoString } from '../../utils';

const MAX_PHOTOS = 10;
const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp,image/gif';

function formatApiError(err) {
  const fieldErrors = err?.data?.errors;
  if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
    return fieldErrors.map((item) => item.msg).join(' • ');
  }
  return err?.message || 'Something went wrong while saving the event.';
}

function getInitialFormState(isEdit, event) {
  if (isEdit && event) {
    return {
      title: event.title || '',
      category: event.category || '',
      description: event.description || '',
      publishAt: toDateTimeLocalValue(event.publishAt),
      isActive: event.isActive !== false,
    };
  }
  return {
    title: '',
    category: '',
    description: '',
    publishAt: toDateTimeLocalValue(new Date().toISOString()),
    isActive: true,
  };
}

function EventFormModal({ isOpen, mode, event, onClose, onSubmit }) {
  const isEdit = mode === 'edit';
  const fileInputRef = useRef(null);

  const [initialPublishAt] = useState(() =>
    isEdit && event ? toDateTimeLocalValue(event.publishAt) : ''
  );
  const [minPublishAt] = useState(() => toDateTimeLocalValue(new Date().toISOString()));
  const [form, setForm] = useState(() => getInitialFormState(isEdit, event));
  const [existingPhotos, setExistingPhotos] = useState(() =>
    isEdit && Array.isArray(event?.photos) ? event.photos : []
  );
  const [selectedFiles, setSelectedFiles] = useState([]); // [{ file, previewUrl }]
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const selectedFilesRef = useRef([]);
  useEffect(() => {
    selectedFilesRef.current = selectedFiles;
  }, [selectedFiles]);

  useEffect(() => {
    return () => {
      selectedFilesRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const handleFieldChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFilesSelected = (e) => {
    const incoming = Array.from(e.target.files || []);
    e.target.value = '';
    if (incoming.length === 0) return;

    const remainingSlots = MAX_PHOTOS - existingPhotos.length - selectedFiles.length;
    if (remainingSlots <= 0) {
      setError(`You can upload a maximum of ${MAX_PHOTOS} photos per event.`);
      return;
    }

    const accepted = incoming.slice(0, remainingSlots).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    if (incoming.length > remainingSlots) {
      setError(`Only ${remainingSlots} more photo(s) can be added (max ${MAX_PHOTOS}).`);
    } else {
      setError('');
    }

    setSelectedFiles((prev) => [...prev, ...accepted]);
  };

  const handleRemoveExistingPhoto = (index) => {
    setExistingPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveNewPhoto = (index) => {
    setSelectedFiles((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim()) {
      setError('Title is required.');
      return;
    }
    if (!form.category.trim()) {
      setError('Category is required.');
      return;
    }
    if (!form.publishAt) {
      setError('Publish date and time is required.');
      return;
    }

    const isoPublishAt = toIsoString(form.publishAt);
    if (!isoPublishAt) {
      setError('Please select a valid publish date and time.');
      return;
    }

    const publishChanged = !isEdit || form.publishAt !== initialPublishAt;
    if (publishChanged && new Date(isoPublishAt).getTime() < Date.now() - 60_000) {
      setError('Publish date and time cannot be in the past.');
      return;
    }

    const formData = new FormData();
    formData.append('title', form.title.trim());
    formData.append('category', form.category.trim());
    formData.append('description', form.description.trim());
    if (publishChanged) {
      formData.append('publishAt', isoPublishAt);
    }
    formData.append('isActive', String(form.isActive));

    if (isEdit) {
      formData.append('photos', JSON.stringify(existingPhotos));
    }

    selectedFiles.forEach((item) => {
      formData.append('photos', item.file);
    });

    setIsSaving(true);
    try {
      await onSubmit(formData);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setIsSaving(false);
    }
  };

  const totalPhotosCount = existingPhotos.length + selectedFiles.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSaving ? () => {} : onClose}
      title={isEdit ? 'Edit Event' : 'Add New Event'}
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="event-form"
            className="btn btn--primary"
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Event'}
          </button>
        </>
      }
    >
      <form id="event-form" className="event-form" onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        ) : null}

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="event-title" className="form-label">
              Title <span className="required-mark">*</span>
            </label>
            <input
              id="event-title"
              type="text"
              className="form-input"
              placeholder="e.g., Annual Tech Summit"
              value={form.title}
              onChange={handleFieldChange('title')}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="event-category" className="form-label">
              Category <span className="required-mark">*</span>
            </label>
            <select
              id="event-category"
              className="form-select"
              value={form.category}
              onChange={handleFieldChange('category')}
              required
            >
              <option value="" disabled>
                Select category
              </option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="event-publishAt" className="form-label">
              Publish Date &amp; Time <span className="required-mark">*</span>
            </label>
            <input
              id="event-publishAt"
              type="datetime-local"
              className="form-input"
              min={minPublishAt}
              value={form.publishAt}
              onChange={handleFieldChange('publishAt')}
              required
            />
          </div>

          <div className="form-group form-group--checkbox">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={handleFieldChange('isActive')}
              />
              <span>Active (visible status)</span>
            </label>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="event-description" className="form-label">
            Description
          </label>
          <textarea
            id="event-description"
            className="form-textarea"
            rows={4}
            placeholder="Write event details, agenda, or highlights..."
            value={form.description}
            onChange={handleFieldChange('description')}
          />
        </div>

        <div className="form-group">
          <div className="photo-section-header">
            <span className="form-label">
              Photos ({totalPhotosCount}/{MAX_PHOTOS})
            </span>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={totalPhotosCount >= MAX_PHOTOS}
            >
              <UploadIcon size={15} />
              <span>Upload Photos</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              multiple
              hidden
              onChange={handleFilesSelected}
            />
          </div>
          <p className="form-hint">
            Supports JPEG, PNG, WEBP, or GIF up to 5 MB each (maximum {MAX_PHOTOS} photos).
          </p>

          {totalPhotosCount > 0 ? (
            <div className="photo-grid">
              {existingPhotos.map((src, index) => (
                <div className="photo-tile" key={`existing-${src}-${index}`}>
                  <img src={src} alt={`Event photo ${index + 1}`} />
                  <span className="photo-tile__tag">Saved</span>
                  <button
                    type="button"
                    className="photo-tile__remove"
                    onClick={() => handleRemoveExistingPhoto(index)}
                    aria-label={`Remove saved photo ${index + 1}`}
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>
              ))}

              {selectedFiles.map((item, index) => (
                <div className="photo-tile" key={`new-${item.previewUrl}`}>
                  <img src={item.previewUrl} alt={`New upload ${index + 1}`} />
                  <span className="photo-tile__tag photo-tile__tag--new">New</span>
                  <button
                    type="button"
                    className="photo-tile__remove"
                    onClick={() => handleRemoveNewPhoto(index)}
                    aria-label={`Remove new photo ${index + 1}`}
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <button
              type="button"
              className="upload-dropzone"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon size={20} />
              <span>Click to select one or more photos</span>
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}

export default EventFormModal;
