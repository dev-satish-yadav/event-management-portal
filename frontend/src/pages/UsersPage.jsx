import { useEffect, useState } from 'react';
import { useAuth } from '../context';
import { userService } from '../services';
import { formatDateTime } from '../utils';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  SearchIcon,
} from '../components/common';

function UsersPage({ onUnauthorized }) {
  const { adminToken } = useAuth();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total_pages: 1,
    total_count: 0,
    prev_enable: false,
    next_enable: false,
  });

  const [filters, setFilters] = useState({
    search: '',
    isActive: '',
    sort: 'createdAt',
    sort_type: 'desc',
    page: 1,
    limit: 10,
  });
  const [searchInput, setSearchInput] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function loadUsers() {
      setIsLoading(true);
      setError('');
      try {
        const response = await userService.listForAdmin(filters, adminToken);
        if (ignore) return;
        setUsers(Array.isArray(response.data) ? response.data : []);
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
        setError(err.message || 'Failed to fetch users.');
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    loadUsers();
    return () => {
      ignore = true;
    };
  }, [filters, adminToken, reloadKey, onUnauthorized]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const handleClearSearch = () => {
    setSearchInput('');
    if (filters.search) {
      setFilters((prev) => ({ ...prev, search: '', page: 1 }));
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      isActive: '',
      sort: 'createdAt',
      sort_type: 'desc',
      page: 1,
      limit: 10,
    });
  };

  const hasActiveFilters = Boolean(filters.search || filters.isActive);

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h2 className="page-heading">Users</h2>
          <p className="page-subheading">
            Registered portal users ({pagination.total_count} total).
          </p>
        </div>
      </div>

      <section className="panel-card">
        <div className="toolbar">
          <form className="toolbar__search" onSubmit={handleSearchSubmit}>
            <div className="toolbar-search-wrap">
              <SearchIcon size={15} className="toolbar-search-wrap__icon" />
              <input
                type="text"
                className="form-input form-input--sm toolbar-search-wrap__input"
                placeholder="Search by name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput ? (
                <button
                  type="button"
                  className="toolbar-search-wrap__clear"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                >
                  <CloseIcon size={13} />
                </button>
              ) : null}
            </div>
            <button type="submit" className="btn btn--secondary btn--sm">
              Search
            </button>
          </form>

          <div className="toolbar__controls">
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
              aria-label="Sort users"
              value={`${filters.sort}:${filters.sort_type}`}
              onChange={(e) => {
                const [sort, sort_type] = e.target.value.split(':');
                setFilters((prev) => ({ ...prev, sort, sort_type, page: 1 }));
              }}
            >
              <option value="createdAt:desc">Joined (Newest)</option>
              <option value="createdAt:asc">Joined (Oldest)</option>
              <option value="name:asc">Name (A–Z)</option>
              <option value="email:asc">Email (A–Z)</option>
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
            {error}{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => setReloadKey((prev) => prev + 1)}
            >
              Retry
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="table-state">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="table-state">
            <p>
              {hasActiveFilters
                ? 'No users match your current filters.'
                : 'No users have registered yet.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={handleResetFilters}
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Age</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const initial = (item.name || 'U').trim().charAt(0).toUpperCase();
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="user-cell">
                          <span className="user-cell__avatar">{initial}</span>
                          <span className="user-cell__name">{item.name}</span>
                        </div>
                      </td>
                      <td>{item.email}</td>
                      <td>{item.age ?? '—'}</td>
                      <td>
                        <span
                          className={`badge ${
                            item.isActive ? 'badge--success' : 'badge--muted'
                          }`}
                        >
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="nowrap">{formatDateTime(item.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="pagination-bar pagination-footer">
        <span className="pagination-bar__info">
          Page {pagination.page} of {pagination.total_pages} · {pagination.total_count} user(s)
        </span>
        <div className="pagination-bar__actions">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            disabled={!pagination.prev_enable || isLoading}
            onClick={() =>
              setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
            }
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
    </div>
  );
}

export default UsersPage;
