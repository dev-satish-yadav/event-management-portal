import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context';
import { useToast } from '../hooks';
import { categoryService } from '../services';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  EditIcon,
  FolderIcon,
  FolderPlusIcon,
  FolderTreeIcon,
  Modal,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '../components/common';
import { CategoryFormModal } from '../components/categories';

function filterTreeByQuery(nodes, query) {
  if (!query) return nodes;
  const lowered = query.toLowerCase();

  return nodes.reduce((acc, node) => {
    const matchesSelf = node.name.toLowerCase().includes(lowered);
    const filteredChildren = filterTreeByQuery(node.children || [], query);

    if (matchesSelf || filteredChildren.length > 0) {
      acc.push({
        ...node,
        children: matchesSelf && filteredChildren.length === 0 ? node.children : filteredChildren,
      });
    }
    return acc;
  }, []);
}

function collectExpandableIds(nodes, out = new Set()) {
  nodes.forEach((node) => {
    if (Array.isArray(node.children) && node.children.length > 0) {
      out.add(node.id);
      collectExpandableIds(node.children, out);
    }
  });
  return out;
}

function CategoryTreeNode({
  node,
  depth = 0,
  expandedIds,
  isSearching,
  onToggle,
  onAddSubcategory,
  onEdit,
  onDelete,
}) {
  const children = Array.isArray(node.children) ? node.children : [];
  const hasChildren = children.length > 0;
  const isExpanded = isSearching || expandedIds.has(node.id);

  return (
    <div className={`cat-node ${depth > 0 ? 'cat-node--nested' : ''}`}>
      <div className="cat-row">
        <div className="cat-row__main">
          {hasChildren ? (
            <button
              type="button"
              className="cat-toggle"
              onClick={() => onToggle(node.id)}
              aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
              aria-expanded={isExpanded}
            >
              {isExpanded ? <ChevronDownIcon size={16} /> : <ChevronRightIcon size={16} />}
            </button>
          ) : (
            <span className="cat-toggle cat-toggle--placeholder" aria-hidden="true" />
          )}

          <span className={`cat-icon ${depth === 0 ? 'cat-icon--root' : ''}`}>
            {hasChildren ? <FolderTreeIcon size={15} /> : <FolderIcon size={15} />}
          </span>

          <div className="cat-row__info">
            <span className="cat-row__name">{node.name}</span>
            <div className="cat-row__meta">
              {hasChildren ? (
                <span className="cat-count-chip">
                  {children.length} {children.length === 1 ? 'sub' : 'subs'}
                </span>
              ) : null}
              <span className="cat-count-chip cat-count-chip--events">
                {node.eventCount || 0} {node.eventCount === 1 ? 'event' : 'events'}
              </span>
            </div>
          </div>
        </div>

        <div className="cat-row__right">
          <span className={`badge ${node.isActive ? 'badge--success' : 'badge--muted'}`}>
            {node.isActive ? 'Active' : 'Inactive'}
          </span>

          <div className="row-actions">
            <button
              type="button"
              className="btn btn--secondary btn--sm cat-add-sub-btn"
              title={`Add subcategory inside ${node.name}`}
              onClick={() => onAddSubcategory(node)}
            >
              <FolderPlusIcon size={14} />
              <span>Subcategory</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              title={`Edit ${node.name}`}
              aria-label={`Edit ${node.name}`}
              onClick={() => onEdit(node)}
            >
              <EditIcon size={16} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--danger"
              title={`Delete ${node.name}`}
              aria-label={`Delete ${node.name}`}
              onClick={() => onDelete(node)}
            >
              <TrashIcon size={16} />
            </button>
          </div>
        </div>
      </div>

      {hasChildren && isExpanded ? (
        <div className="cat-children">
          {children.map((child) => (
            <CategoryTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              expandedIds={expandedIds}
              isSearching={isSearching}
              onToggle={onToggle}
              onAddSubcategory={onAddSubcategory}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function CategoriesPage({ onUnauthorized }) {
  const { adminToken } = useAuth();
  const { toast, showToast } = useToast();

  const [tree, setTree] = useState([]);
  const [flat, setFlat] = useState([]);
  const [counts, setCounts] = useState({ total: 0, roots: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [reloadKey, setReloadKey] = useState(0);

  const [formModal, setFormModal] = useState({
    isOpen: false,
    mode: 'create',
    category: null,
    defaultParentId: null,
  });

  const [deleteState, setDeleteState] = useState({
    category: null,
    isDeleting: false,
    error: '',
  });

  useEffect(() => {
    let ignore = false;

    async function loadCategories() {
      setIsLoading(true);
      setError('');
      try {
        const response = await categoryService.getTree(adminToken);
        if (ignore) return;
        const nextTree = Array.isArray(response.tree) ? response.tree : [];
        const nextFlat = Array.isArray(response.flat) ? response.flat : [];
        setTree(nextTree);
        setFlat(nextFlat);
        setCounts({
          total: response.total_count || nextFlat.length,
          roots: response.root_count || nextTree.length,
        });
        setExpandedIds((prev) =>
          prev.size === 0 ? collectExpandableIds(nextTree) : prev
        );
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          onUnauthorized();
          return;
        }
        setError(err.message || 'Failed to load categories.');
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    loadCategories();
    return () => {
      ignore = true;
    };
  }, [adminToken, reloadKey, onUnauthorized]);

  const filteredTree = useMemo(
    () => filterTreeByQuery(tree, searchQuery.trim()),
    [tree, searchQuery]
  );

  const isSearching = searchQuery.trim().length > 0;
  const nestedCount = Math.max(0, counts.total - counts.roots);

  const handleToggleNode = useCallback((id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleExpandAll = () => {
    setExpandedIds(collectExpandableIds(tree));
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
  };

  const handleOpenCreateRoot = () => {
    setFormModal({
      isOpen: true,
      mode: 'create',
      category: null,
      defaultParentId: null,
    });
  };

  const handleOpenAddSubcategory = (parentNode) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(parentNode.id);
      return next;
    });
    setFormModal({
      isOpen: true,
      mode: 'create',
      category: null,
      defaultParentId: parentNode.id,
    });
  };

  const handleOpenEdit = (node) => {
    setFormModal({
      isOpen: true,
      mode: 'edit',
      category: node,
      defaultParentId: null,
    });
  };

  const handleCloseForm = () => {
    setFormModal({
      isOpen: false,
      mode: 'create',
      category: null,
      defaultParentId: null,
    });
  };

  const handleSubmitForm = async (payload) => {
    try {
      if (formModal.mode === 'edit' && formModal.category) {
        await categoryService.update(formModal.category.id, payload, adminToken);
        showToast('Category updated successfully.');
      } else {
        await categoryService.create(payload, adminToken);
        if (payload.parentId) {
          setExpandedIds((prev) => {
            const next = new Set(prev);
            next.add(payload.parentId);
            return next;
          });
        }
        showToast('Category created successfully.');
      }
      handleCloseForm();
      setReloadKey((prev) => prev + 1);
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
    if (!deleteState.category) return;
    setDeleteState((prev) => ({ ...prev, isDeleting: true, error: '' }));
    try {
      await categoryService.remove(deleteState.category.id, adminToken);
      setDeleteState({ category: null, isDeleting: false, error: '' });
      showToast('Category deleted successfully.');
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      if (err.status === 401) {
        setDeleteState({ category: null, isDeleting: false, error: '' });
        onUnauthorized();
        return;
      }
      setDeleteState((prev) => ({
        ...prev,
        isDeleting: false,
        error: err.message || 'Failed to delete category.',
      }));
    }
  };

  return (
    <div className="page-stack">
      {toast ? (
        <div className="toast-banner" role="status">
          {toast}
        </div>
      ) : null}

      <div className="page-header-row">
        <div>
          <h2 className="page-heading">Categories</h2>
          <p className="page-subheading">
            Organize nested categories and add subcategories inside any category.
          </p>
        </div>
        <button type="button" className="btn btn--primary" onClick={handleOpenCreateRoot}>
          <PlusIcon size={16} />
          <span>Add Category</span>
        </button>
      </div>

      <section className="stats-grid">
        <article className="stat-card">
          <span className="stat-card__label">Total Categories</span>
          <strong className="stat-card__value">{isLoading ? '—' : counts.total}</strong>
        </article>
        <article className="stat-card">
          <span className="stat-card__label">Root Categories</span>
          <strong className="stat-card__value">{isLoading ? '—' : counts.roots}</strong>
        </article>
        <article className="stat-card">
          <span className="stat-card__label">Subcategories</span>
          <strong className="stat-card__value stat-card__value--muted">
            {isLoading ? '—' : nestedCount}
          </strong>
        </article>
      </section>

      <section className="panel-card">
        <div className="toolbar">
          <div className="toolbar__search">
            <div className="toolbar-search-wrap">
              <SearchIcon size={15} className="toolbar-search-wrap__icon" />
              <input
                type="text"
                className="form-input form-input--sm toolbar-search-wrap__input"
                placeholder="Search categories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery ? (
                <button
                  type="button"
                  className="toolbar-search-wrap__clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <CloseIcon size={13} />
                </button>
              ) : null}
            </div>
          </div>

          <div className="toolbar__controls">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={handleExpandAll}
              disabled={tree.length === 0}
            >
              Expand All
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={handleCollapseAll}
              disabled={tree.length === 0}
            >
              Collapse All
            </button>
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
          <div className="table-state">Loading categories...</div>
        ) : filteredTree.length === 0 ? (
          <div className="table-state">
            <FolderTreeIcon size={26} />
            <p>
              {isSearching
                ? `No categories match "${searchQuery.trim()}".`
                : 'No categories created yet. Add your first category to get started.'}
            </p>
            {isSearching ? (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setSearchQuery('')}
              >
                Clear search
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleOpenCreateRoot}
              >
                <PlusIcon size={15} />
                <span>Add Category</span>
              </button>
            )}
          </div>
        ) : (
          <div className="cat-tree">
            {filteredTree.map((node) => (
              <CategoryTreeNode
                key={node.id}
                node={node}
                depth={0}
                expandedIds={expandedIds}
                isSearching={isSearching}
                onToggle={handleToggleNode}
                onAddSubcategory={handleOpenAddSubcategory}
                onEdit={handleOpenEdit}
                onDelete={(target) =>
                  setDeleteState({ category: target, isDeleting: false, error: '' })
                }
              />
            ))}
          </div>
        )}
      </section>

      {formModal.isOpen ? (
        <CategoryFormModal
          key={`${formModal.mode}-${formModal.category?.id || formModal.defaultParentId || 'root'}`}
          isOpen
          mode={formModal.mode}
          category={formModal.category}
          defaultParentId={formModal.defaultParentId}
          tree={tree}
          flatCategories={flat}
          onClose={handleCloseForm}
          onSubmit={handleSubmitForm}
        />
      ) : null}

      <Modal
        isOpen={Boolean(deleteState.category)}
        onClose={
          deleteState.isDeleting
            ? () => {}
            : () => setDeleteState({ category: null, isDeleting: false, error: '' })
        }
        title="Delete Category"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setDeleteState({ category: null, isDeleting: false, error: '' })}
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
          Are you sure you want to delete{' '}
          <strong>{deleteState.category?.name}</strong>? Categories with subcategories
          or assigned events cannot be deleted until emptied.
        </p>
      </Modal>
    </div>
  );
}

export default CategoriesPage;
