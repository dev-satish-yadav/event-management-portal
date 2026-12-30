import { useEffect, useState } from 'react';
import { APP_NAME } from '../constants';
import { useAuth } from '../context';
import { useToast } from '../hooks';
import { categoryService, eventService } from '../services';
import { formatDateTime } from '../utils';
import {
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
  CloseIcon,
  Header,
  ImageIcon,
  LogoutIcon,
  Modal,
  PaginationBar,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  TrashIcon,
} from '../components/common';
import { EventFormModal } from '../components/events';

function UserEventsPage({ onViewEvent, onLogout, onUnauthorized }) {
  const { user, userToken } = useAuth();
  const { toast, showToast } = useToast();

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 9,
    total_pages: 1,
    total_count: 0,
    prev_enable: false,
    next_enable: false,
  });

  const [categoryOptions, setCategoryOptions] = useState([]);
  const [feedMode, setFeedMode] = useState('all'); // 'all' | 'mine'
  const isMineMode = feedMode === 'mine';

  const [filters, setFilters] = useState({
    categoryId: '',
    search: '',
    sort: 'publishAt',
    sort_type: 'desc',
    page: 1,
    limit: 9,
  });
  const [searchInput, setSearchInput] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteState, setDeleteState] = useState({
    event: null,
    isDeleting: false,
    error: '',
  });

  useEffect(() => {
    let ignore = false;
    categoryService
      .getUserTree(userToken)
      .then((res) => {
        if (!ignore) setCategoryOptions(Array.isArray(res.flat) ? res.flat : []);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [userToken]);

  useEffect(() => {
    let ignore = false;

    async function loadEvents() {
      setIsLoading(true);
      setError('');
      try {
        const requestParams = isMineMode ? { ...filters, mine: 'true' } : filters;
        const response = await eventService.listForUser(requestParams, userToken);
        if (ignore) return;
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
        if (ignore) return;
        if (err.status === 401) {
          onUnauthorized();
          return;
        }
        setError(err.message || 'Failed to load events.');
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    loadEvents();
    return () => {
      ignore = true;
    };
  }, [filters, isMineMode, userToken, reloadKey, onUnauthorized]);

  const handleRetry = () => setReloadKey((prev) => prev + 1);

  const handleSwitchFeed = (nextMode) => {
    if (nextMode === feedMode) return;
    setFeedMode(nextMode);
    setFilters((prev) => ({ ...prev, page: 1 }));
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const handleClearSearch = () => {
    setSearchInput('');
    if (filters.search) {
      setFilters((prev) => ({ ...prev, search: '', page: 1 }));
    }
  };

  const handleSelectCategory = (categoryId) => {
    setFilters((prev) => ({ ...prev, categoryId, page: 1 }));
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setFilters({
      categoryId: '',
      search: '',
      sort: 'publishAt',
      sort_type: 'desc',
      page: 1,
      limit: 9,
    });
  };

  const handleCreateSubmit = async (formData) => {
    try {
      const response = await eventService.createForUser(formData, userToken);
      const created = response?.data;
      setIsCreateOpen(false);
      const isPublished =
        typeof created?.isPublished === 'boolean'
          ? created.isPublished
          : created?.publishAt
            ? new Date(created.publishAt).getTime() <= Date.now()
            : false;
      showToast(
        isPublished
          ? 'Event created and published!'
          : 'Event scheduled! View it under My Events until publish time.'
      );
      if (!isPublished) {
        setFeedMode('mine');
      }
      setFilters((prev) => ({ ...prev, page: 1 }));
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      if (err.status === 401) {
        setIsCreateOpen(false);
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
      await eventService.removeForUser(deleteState.event.id, userToken);
      setDeleteState({ event: null, isDeleting: false, error: '' });
      showToast('Event deleted successfully.');
      setReloadKey((prev) => prev + 1);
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

  const hasActiveFilters = Boolean(filters.categoryId || filters.search);
  const firstName = (user?.name || 'Guest').trim().split(/\s+/)[0];
  const userInitial = (user?.name || 'U').trim().charAt(0).toUpperCase();
  const activeCategoryObj = categoryOptions.find(
    (item) => String(item.id) === String(filters.categoryId)
  );
  const sectionLabel =
    activeCategoryObj?.path ||
    (filters.search
      ? `Results for "${filters.search}"`
      : isMineMode
        ? 'My Events'
        : 'All Events');

  return (
    <div className="user-portal-shell">
      {toast ? (
        <div className="toast-banner" role="status">
          {toast}
        </div>
      ) : null}

      <Header
        className="portal-header"
        action={
          <div className="portal-header__actions">
            <button
              type="button"
              className="btn btn--primary btn--sm portal-add-btn"
              onClick={() => setIsCreateOpen(true)}
            >
              <PlusIcon size={15} />
              <span>Add Event</span>
            </button>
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

      <section className="portal-hero-strip">
        <div className="portal-hero-strip__glow portal-hero-strip__glow--one" />
        <div className="portal-hero-strip__glow portal-hero-strip__glow--two" />
        <div className="portal-hero-strip__grid" />

        <div className="container portal-hero-strip__inner">
          <div className="portal-hero-strip__copy">
            <span className="portal-eyebrow">
              <SparklesIcon size={12} />
              <span>Welcome back, {firstName}</span>
            </span>
            <h1 className="portal-hero__title">Discover upcoming &amp; live events</h1>
            <p className="portal-hero__subtitle">
              Browse curated events, share your own moments, and explore multi-photo galleries.
            </p>
          </div>

          <form className="hero-search" onSubmit={handleSearchSubmit}>
            <SearchIcon size={18} className="hero-search__icon" />
            <input
              type="text"
              className="hero-search__input"
              placeholder="Search events by title or topic..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput ? (
              <button
                type="button"
                className="hero-search__clear"
                onClick={handleClearSearch}
                aria-label="Clear search"
              >
                <CloseIcon size={14} />
              </button>
            ) : null}
            <button type="submit" className="hero-search__btn">
              Search
            </button>
          </form>
        </div>
      </section>

      <main className="container user-portal-main">
        <div className="portal-filter-bar">
          <div className="portal-filter-bar__left">
            <div className="feed-tabs" role="tablist" aria-label="Event feed">
              <button
                type="button"
                role="tab"
                aria-selected={!isMineMode}
                className={`feed-tabs__btn ${!isMineMode ? 'feed-tabs__btn--active' : ''}`}
                onClick={() => handleSwitchFeed('all')}
              >
                All Events
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isMineMode}
                className={`feed-tabs__btn ${isMineMode ? 'feed-tabs__btn--active' : ''}`}
                onClick={() => handleSwitchFeed('mine')}
              >
                My Events
              </button>
            </div>

            <div className="category-pills" role="tablist" aria-label="Event categories">
              <button
                type="button"
                role="tab"
                aria-selected={filters.categoryId === ''}
                className={`pill-btn ${filters.categoryId === '' ? 'pill-btn--active' : ''}`}
                onClick={() => handleSelectCategory('')}
              >
                All
              </button>
              {categoryOptions
                .filter((item) => item.depth === 0)
                .map((cat) => {
                  const value = String(cat.id);
                  const isActive = filters.categoryId === value;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`pill-btn ${isActive ? 'pill-btn--active' : ''}`}
                      onClick={() => handleSelectCategory(value)}
                    >
                      {cat.name}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="portal-filter-bar__right">
            {hasActiveFilters ? (
              <button
                type="button"
                className="pill-reset-btn"
                onClick={handleResetFilters}
              >
                Reset
              </button>
            ) : null}
            <select
              className="form-select form-select--sm sort-select"
              aria-label="Sort events"
              value={`${filters.sort}:${filters.sort_type}`}
              onChange={(e) => {
                const [sort, sort_type] = e.target.value.split(':');
                setFilters((prev) => ({ ...prev, sort, sort_type, page: 1 }));
              }}
            >
              <option value="publishAt:desc">Newest Published</option>
              <option value="publishAt:asc">Oldest Published</option>
              <option value="title:asc">Title (A–Z)</option>
            </select>
          </div>
        </div>

        {error ? (
          <div className="alert alert--error" role="alert">
            {error}{' '}
            <button type="button" className="link-btn" onClick={handleRetry}>
              Retry
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="events-card-grid" aria-label="Loading events">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div className="event-card event-card--skeleton" key={item}>
                <div className="skeleton-media skeleton-shimmer" />
                <div className="event-card__body">
                  <div className="skeleton-line skeleton-line--lg skeleton-shimmer" />
                  <div className="skeleton-line skeleton-shimmer" />
                  <div className="skeleton-line skeleton-line--sm skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="portal-empty">
            <div className="portal-empty__icon">
              <CalendarIcon size={28} />
            </div>
            <h2>No events found</h2>
            <p>
              {hasActiveFilters
                ? 'Try clearing your search query or switching to another category.'
                : isMineMode
                  ? 'You have not created any events yet.'
                  : 'No events have been published yet. Check back soon!'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={handleResetFilters}
              >
                Clear filters
              </button>
            ) : isMineMode ? (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => setIsCreateOpen(true)}
              >
                <PlusIcon size={15} />
                <span>Create Event</span>
              </button>
            ) : null}
          </div>
        ) : (
          <section className="feed-section">
            <div className="feed-section__header">
              <h2 className="feed-section__title">{sectionLabel}</h2>
              <span className="feed-section__count">
                {pagination.total_count}{' '}
                {pagination.total_count === 1 ? 'event' : 'events'}
              </span>
            </div>

            <div className="events-card-grid">
              {events.map((ev) => {
                const photos = Array.isArray(ev.photos) ? ev.photos : [];
                const coverPhoto = photos[0];
                const isPublished =
                  typeof ev.isPublished === 'boolean'
                    ? ev.isPublished
                    : ev.publishAt
                      ? new Date(ev.publishAt).getTime() <= Date.now()
                      : true;

                return (
                  <article
                    key={ev.id}
                    className="event-card"
                    onClick={() => onViewEvent(ev.id)}
                  >
                    <div className="event-card__media">
                      {coverPhoto ? (
                        <img src={coverPhoto} alt={ev.title} loading="lazy" />
                      ) : (
                        <div className="event-card__placeholder">
                          <ImageIcon size={28} />
                          <span>No photo</span>
                        </div>
                      )}
                      <div className="event-card__scrim" />
                      <div className="event-card__top-badges">
                        <span className="event-card__category-pill">{ev.category}</span>
                        {!isPublished ? (
                          <span className="event-card__waiting-pill">Waiting</span>
                        ) : null}
                      </div>
                      {ev.isOwner ? (
                        <button
                          type="button"
                          className="event-card__delete-btn"
                          title="Delete your event"
                          aria-label={`Delete ${ev.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteState({ event: ev, isDeleting: false, error: '' });
                          }}
                        >
                          <TrashIcon size={14} />
                        </button>
                      ) : null}
                      {photos.length > 0 ? (
                        <span className="event-card__photo-count">
                          <ImageIcon size={12} />
                          <span>{photos.length}</span>
                        </span>
                      ) : null}
                    </div>
                    <div className="event-card__body">
                      <h3 className="event-card__title">{ev.title}</h3>
                      <p className="event-card__desc">
                        {ev.description || 'Click to view event details and gallery.'}
                      </p>
                      <div className="event-card__footer">
                        <span className="event-card__date">
                          <ClockIcon size={13} />
                          <span>{formatDateTime(ev.publishAt)}</span>
                        </span>
                        <button
                          type="button"
                          className="event-card__cta"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewEvent(ev.id);
                          }}
                        >
                          <span>Explore</span>
                          <ArrowRightIcon size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <PaginationBar
          className="portal-pagination"
          page={pagination.page}
          totalPages={pagination.total_pages}
          totalCount={pagination.total_count}
          itemLabel="event(s)"
          prevEnable={pagination.prev_enable}
          nextEnable={pagination.next_enable}
          isLoading={isLoading}
          onPrev={() => setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
          onNext={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
        />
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

      {isCreateOpen ? (
        <EventFormModal
          key="user-create-event"
          isOpen
          mode="create"
          variant="user"
          onClose={() => setIsCreateOpen(false)}
          onSubmit={handleCreateSubmit}
        />
      ) : null}

      <Modal
        isOpen={Boolean(deleteState.event)}
        onClose={
          deleteState.isDeleting
            ? () => {}
            : () => setDeleteState({ event: null, isDeleting: false, error: '' })
        }
        title="Delete Event"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setDeleteState({ event: null, isDeleting: false, error: '' })}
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
          Are you sure you want to delete <strong>{deleteState.event?.title}</strong>?
        </p>
      </Modal>
    </div>
  );
}

export default UserEventsPage;
