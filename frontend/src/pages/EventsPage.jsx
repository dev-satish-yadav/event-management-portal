import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context';
import { useToast } from '../hooks';
import { categoryService, eventService } from '../services';
import { formatDateTime } from '../utils';
import {
  EditIcon,
  EyeIcon,
  ImageIcon,
  PaginationBar,
  PlusIcon,
  RotateCcwIcon,
  TrashIcon,
} from '../components/common';
import {
  DeleteConfirmModal,
  EventFormModal,
} from '../components/events';

function EventsPage({ onViewEvent, onUnauthorized }) {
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

  const [viewMode, setViewMode] = useState('active'); // 'active' | 'trash'
  const isTrashView = viewMode === 'trash';

  const [categoryOptions, setCategoryOptions] = useState([]);
  const [filters, setFilters] = useState({
    categoryId: '',
    publishStatus: '',
    sort: 'publishAt',
    sort_type: 'desc',
    page: 1,
    limit: 10,
  });

  useEffect(() => {
    let ignore = false;
    categoryService
      .getTree(adminToken)
      .then((res) => {
        if (!ignore) setCategoryOptions(Array.isArray(res.flat) ? res.flat : []);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [adminToken]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const { toast, showToast } = useToast();

  const [formModal, setFormModal] = useState({ isOpen: false, mode: 'create', event: null });
  const [deleteState, setDeleteState] = useState({
    event: null,
    isDeleting: false,
    error: '',
  });
  const [restoringId, setRestoringId] = useState(null);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const requestParams = isTrashView
        ? { ...filters, publishStatus: '', deleted: 'only', sort: 'deletedAt', sort_type: 'desc' }
        : filters;
      const response = await eventService.list(requestParams, adminToken);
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
  }, [filters, isTrashView, adminToken, onUnauthorized]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleSwitchView = (nextMode) => {
    if (nextMode === viewMode) return;
    setViewMode(nextMode);
    setFilters((prev) => ({ ...prev, page: 1 }));
  };

  const handleResetFilters = () => {
    setFilters({
      categoryId: '',
      publishStatus: '',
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

  const handleConfirmDelete = async (deleteType) => {
    if (!deleteState.event) return;
    setDeleteState((prev) => ({ ...prev, isDeleting: true, error: '' }));
    try {
      const response = await eventService.remove(deleteState.event.id, adminToken, deleteType);
      setDeleteState({ event: null, isDeleting: false, error: '' });
      showToast(
        response?.message ||
          (deleteType === 'permanent'
            ? 'Event permanently deleted.'
            : 'Event moved to trash.')
      );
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

  const handleRestore = async (event) => {
    setRestoringId(event.id);
    setError('');
    try {
      await eventService.restore(event.id, adminToken);
      showToast(`"${event.title}" restored successfully.`);
      await fetchEvents();
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || 'Failed to restore event.');
    } finally {
      setRestoringId(null);
    }
  };

  const hasActiveFilters = Boolean(filters.categoryId || filters.publishStatus);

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
            {isTrashView
              ? `Temporarily deleted events (${pagination.total_count} in trash).`
              : `Create, edit, publish, and manage event photos (${pagination.total_count} total).`}
          </p>
        </div>
        {!isTrashView ? (
          <button type="button" className="btn btn--primary" onClick={handleOpenCreate}>
            <PlusIcon size={16} />
            <span>Add Event</span>
          </button>
        ) : null}
      </div>

      <div className="view-tabs" role="tablist" aria-label="Event list view">
        <button
          type="button"
          role="tab"
          aria-selected={!isTrashView}
          className={`view-tabs__btn ${!isTrashView ? 'view-tabs__btn--active' : ''}`}
          onClick={() => handleSwitchView('active')}
        >
          Events
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isTrashView}
          className={`view-tabs__btn ${isTrashView ? 'view-tabs__btn--active' : ''}`}
          onClick={() => handleSwitchView('trash')}
        >
          Trash
        </button>
      </div>

      <section className="panel-card">
        <div className="toolbar">
          <div className="toolbar__controls">
            <select
              className="form-select form-select--sm"
              aria-label="Filter by category"
              value={filters.categoryId}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, categoryId: e.target.value, page: 1 }))
              }
            >
              <option value="">All Categories</option>
              {categoryOptions.map((item) => (
                <option key={item.id} value={String(item.id)}>
                  {`${'— '.repeat(item.depth)}${item.name}`}
                </option>
              ))}
            </select>

            {!isTrashView ? (
              <>
                <select
                  className="form-select form-select--sm"
                  aria-label="Filter by publish status"
                  value={filters.publishStatus}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, publishStatus: e.target.value, page: 1 }))
                  }
                >
                  <option value="">All Publish Status</option>
                  <option value="published">Published</option>
                  <option value="not_published">Not Published (Waiting)</option>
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
              </>
            ) : null}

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
          <div className="table-state">
            {isTrashView ? 'Loading trash...' : 'Loading events...'}
          </div>
        ) : events.length === 0 ? (
          <div className="table-state">
            <p>
              {isTrashView
                ? 'Trash is empty. Temporarily deleted events appear here.'
                : hasActiveFilters
                  ? 'No events match your current filters.'
                  : 'No events found yet. Click "Add Event" to create your first one.'}
            </p>
            {hasActiveFilters ? (
              <button type="button" className="btn btn--secondary btn--sm" onClick={handleResetFilters}>
                Clear filters
              </button>
            ) : !isTrashView ? (
              <button type="button" className="btn btn--primary btn--sm" onClick={handleOpenCreate}>
                <PlusIcon size={15} />
                <span>Add Event</span>
              </button>
            ) : null}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Created By</th>
                  <th>Photos</th>
                  <th>{isTrashView ? 'Deleted At' : 'Publish Date & Time'}</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => {
                  const photos = Array.isArray(event.photos) ? event.photos : [];
                  const firstPhoto = photos[0];
                  const creatorName = event.adminCreator?.name || event.creator?.name || '—';
                  const creatorRole = event.adminCreator
                    ? event.adminCreator.role || 'admin'
                    : event.creator
                      ? 'user'
                      : '';
                  const isPublished =
                    typeof event.isPublished === 'boolean'
                      ? event.isPublished
                      : event.publishAt
                        ? new Date(event.publishAt).getTime() <= Date.now()
                        : false;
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
                      <td>
                        <div className="creator-cell">
                          <span className="creator-cell__name">{creatorName}</span>
                          {creatorRole ? (
                            <span className="creator-cell__role">{creatorRole}</span>
                          ) : null}
                        </div>
                      </td>
                      <td>{photos.length}</td>
                      <td className="nowrap">
                        {formatDateTime(isTrashView ? event.deletedAt : event.publishAt)}
                      </td>
                      <td>
                        {isTrashView ? (
                          <span className="badge badge--danger">Deleted</span>
                        ) : (
                          <span
                            className={`badge ${isPublished ? 'badge--info' : 'badge--warning'}`}
                          >
                            {isPublished ? 'Published' : 'Waiting'}
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="View details"
                            aria-label={`View ${event.title}`}
                            onClick={() => onViewEvent(event.id)}
                          >
                            <EyeIcon size={16} />
                          </button>

                          {isTrashView ? (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Restore event"
                              aria-label={`Restore ${event.title}`}
                              disabled={restoringId === event.id}
                              onClick={() => handleRestore(event)}
                            >
                              <RotateCcwIcon size={16} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit event"
                              aria-label={`Edit ${event.title}`}
                              onClick={() => handleOpenEdit(event)}
                            >
                              <EditIcon size={16} />
                            </button>
                          )}

                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title={isTrashView ? 'Delete permanently' : 'Delete event'}
                            aria-label={
                              isTrashView
                                ? `Permanently delete ${event.title}`
                                : `Delete ${event.title}`
                            }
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
      </section>

      <PaginationBar
        className="pagination-footer"
        page={pagination.page}
        totalPages={pagination.total_pages}
        totalCount={pagination.total_count}
        itemLabel="item(s)"
        prevEnable={pagination.prev_enable}
        nextEnable={pagination.next_enable}
        isLoading={isLoading}
        onPrev={() => setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
        onNext={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
      />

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

      {deleteState.event ? (
        <DeleteConfirmModal
          key={`delete-${deleteState.event.id}-${deleteState.event.deletedAt || 'active'}`}
          isOpen
          event={deleteState.event}
          isDeleting={deleteState.isDeleting}
          error={deleteState.error}
          onClose={() => setDeleteState({ event: null, isDeleting: false, error: '' })}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

export default EventsPage;
