import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context';
import { EVENT_CATEGORIES } from '../constants';
import { eventService } from '../services';
import { formatDateTime } from '../utils';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  EditIcon,
  EyeIcon,
  ImageIcon,
  PlusIcon,
  TrashIcon,
} from '../components/common';
import {
  DeleteConfirmModal,
  EventDetailModal,
  EventFormModal,
} from '../components/events';

function EventsPage({ onUnauthorized }) {
  const { adminToken } = useAuth();

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total_pages: 1,
    total_count: 0,
    prev_enable: false,
    next_enable: false,
  });

  const [filters, setFilters] = useState({
    category: '',
    isActive: '',
    sort: 'publishAt',
    sort_type: 'desc',
    page: 1,
    limit: 10,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [formModal, setFormModal] = useState({ isOpen: false, mode: 'create', event: null });
  const [detailEvent, setDetailEvent] = useState(null);
  const [deleteState, setDeleteState] = useState({
    event: null,
    isDeleting: false,
    error: '',
  });

  const showToast = useCallback((message) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await eventService.list(filters, adminToken);
      setEvents(Array.isArray(response.data) ? response.data : []);
      setPagination({
        page: response.page || 1,
        per_page: response.per_page || filters.limit,
        total_pages: response.total_pages || 1,
        total_count: response.total_count || 0,
        prev_enable: Boolean(response.prev_enable),
        next_enable: Boolean(response.next_enable),
      });
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || 'Failed to fetch events.');
    } finally {
      setIsLoading(false);
    }
  }, [filters, adminToken, onUnauthorized]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleResetFilters = () => {
    setFilters({
      category: '',
      isActive: '',
      sort: 'publishAt',
      sort_type: 'desc',
      page: 1,
      limit: 10,
    });
  };

  const handleOpenCreate = () => {
    setFormModal({ isOpen: true, mode: 'create', event: null });
  };

  const handleOpenEdit = (event) => {
    setFormModal({ isOpen: true, mode: 'edit', event });
  };

  const handleCloseForm = () => {
    setFormModal({ isOpen: false, mode: 'create', event: null });
  };

  const handleSubmitForm = async (formData) => {
    try {
      if (formModal.mode === 'edit' && formModal.event) {
        await eventService.update(formModal.event.id, formData, adminToken);
        showToast('Event updated successfully.');
      } else {
        await eventService.create(formData, adminToken);
        showToast('Event created successfully.');
      }
      handleCloseForm();
      await fetchEvents();
    } catch (err) {
      if (err.status === 401) {
        handleCloseForm();
        onUnauthorized();
        return;
      }
      throw err;
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteState.event) return;
    setDeleteState((prev) => ({ ...prev, isDeleting: true, error: '' }));
    try {
      await eventService.remove(deleteState.event.id, adminToken);
      setDeleteState({ event: null, isDeleting: false, error: '' });
      showToast('Event deleted successfully.');
      await fetchEvents();
    } catch (err) {
      if (err.status === 401) {
        setDeleteState({ event: null, isDeleting: false, error: '' });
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

  const hasActiveFilters = Boolean(filters.category || filters.isActive);

  return (
    <div className="page-stack">
      {toast ? (
        <div className="toast-banner" role="status">
          {toast}
        </div>
      ) : null}

      <div className="page-header-row">
        <div>
          <h2 className="page-heading">Events</h2>
          <p className="page-subheading">
            Create, edit, publish, and manage event photos ({pagination.total_count} total).
          </p>
        </div>
        <button type="button" className="btn btn--primary" onClick={handleOpenCreate}>
          <PlusIcon size={16} />
          <span>Add Event</span>
        </button>
      </div>

      <section className="panel-card">
        <div className="toolbar">
          <div className="toolbar__controls">
            <select
              className="form-select form-select--sm"
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))
              }
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              className="form-select form-select--sm"
              aria-label="Filter by status"
              value={filters.isActive}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, isActive: e.target.value, page: 1 }))
              }
            >
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>

            <select
              className="form-select form-select--sm"
              aria-label="Sort by"
              value={`${filters.sort}:${filters.sort_type}`}
              onChange={(e) => {
                const [sort, sort_type] = e.target.value.split(':');
                setFilters((prev) => ({ ...prev, sort, sort_type, page: 1 }));
              }}
            >
              <option value="publishAt:desc">Publish Date (Newest)</option>
              <option value="publishAt:asc">Publish Date (Oldest)</option>
              <option value="createdAt:desc">Created (Newest)</option>
              <option value="title:asc">Title (A–Z)</option>
              <option value="category:asc">Category (A–Z)</option>
            </select>

            {hasActiveFilters ? (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={handleResetFilters}
              >
                Reset
              </button>
            ) : null}
          </div>
        </div>

        {error ? (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        ) : null}

        {isLoading ? (
          <div className="table-state">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="table-state">
            <p>
              {hasActiveFilters
                ? 'No events match your current filters.'
                : 'No events found yet. Click "Add Event" to create your first one.'}
            </p>
            {hasActiveFilters ? (
              <button type="button" className="btn btn--secondary btn--sm" onClick={handleResetFilters}>
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn--primary btn--sm" onClick={handleOpenCreate}>
                <PlusIcon size={15} />
                <span>Add Event</span>
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Photos</th>
                  <th>Publish Date &amp; Time</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => {
                  const photos = Array.isArray(event.photos) ? event.photos : [];
                  const firstPhoto = photos[0];
                  return (
                    <tr key={event.id}>
                      <td>
                        <div className="event-cell">
                          <div className="event-thumb">
                            {firstPhoto ? (
                              <img src={firstPhoto} alt={event.title} />
                            ) : (
                              <ImageIcon size={16} />
                            )}
                          </div>
                          <div>
                            <div className="event-cell__title">{event.title}</div>
                            <div className="event-cell__desc">
                              {event.description || 'No description'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge--neutral">{event.category}</span>
                      </td>
                      <td>{photos.length}</td>
                      <td className="nowrap">{formatDateTime(event.publishAt)}</td>
                      <td>
                        <span className={`badge ${event.isActive ? 'badge--success' : 'badge--muted'}`}>
                          {event.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="View details"
                            aria-label={`View ${event.title}`}
                            onClick={() => setDetailEvent(event)}
                          >
                            <EyeIcon size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit event"
                            aria-label={`Edit ${event.title}`}
                            onClick={() => handleOpenEdit(event)}
                          >
                            <EditIcon size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title="Delete event"
                            aria-label={`Delete ${event.title}`}
                            onClick={() =>
                              setDeleteState({ event, isDeleting: false, error: '' })
                            }
                          >
                            <TrashIcon size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination-bar">
          <span className="pagination-bar__info">
            Page {pagination.page} of {pagination.total_pages} · {pagination.total_count} item(s)
          </span>
          <div className="pagination-bar__actions">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={!pagination.prev_enable || isLoading}
              onClick={() => setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
            >
              <ChevronLeftIcon size={15} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={!pagination.next_enable || isLoading}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
            >
              <span>Next</span>
              <ChevronRightIcon size={15} />
            </button>
          </div>
        </div>
      </section>

      {formModal.isOpen ? (
        <EventFormModal
          key={formModal.mode === 'edit' && formModal.event ? `edit-${formModal.event.id}` : 'create'}
          isOpen={formModal.isOpen}
          mode={formModal.mode}
          event={formModal.event}
          onClose={handleCloseForm}
          onSubmit={handleSubmitForm}
        />
      ) : null}

      <EventDetailModal
        isOpen={Boolean(detailEvent)}
        event={detailEvent}
        onClose={() => setDetailEvent(null)}
        onEdit={handleOpenEdit}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteState.event)}
        event={deleteState.event}
        isDeleting={deleteState.isDeleting}
        error={deleteState.error}
        onClose={() => setDeleteState({ event: null, isDeleting: false, error: '' })}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default EventsPage;
