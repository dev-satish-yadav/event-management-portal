import { useMemo, useState } from 'react';
import { Modal } from '../common';
import { formatApiError } from '../../utils';

function collectSubtreeIds(nodes, targetId) {
  const excluded = new Set();

  const mark = (node) => {
    excluded.add(node.id);
    if (Array.isArray(node.children)) {
      node.children.forEach(mark);
    }
  };

  const find = (list) => {
    for (const node of list) {
      if (node.id === targetId) {
        mark(node);
        return true;
      }
      if (Array.isArray(node.children) && find(node.children)) {
        return true;
      }
    }
    return false;
  };

  find(nodes);
  return excluded;
}

function CategoryFormModal({
  isOpen,
  mode,
  category,
  defaultParentId = null,
  tree = [],
  flatCategories = [],
  onClose,
  onSubmit,
}) {
  const isEdit = mode === 'edit';
  const [name, setName] = useState(() => (isEdit && category ? category.name : ''));
  const [parentId, setParentId] = useState(() => {
    if (isEdit && category) {
      return category.parentId ? String(category.parentId) : '';
    }
    return defaultParentId ? String(defaultParentId) : '';
  });
  const [isActive, setIsActive] = useState(() =>
    isEdit && category ? category.isActive !== false : true
  );
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const disallowedParentIds = useMemo(() => {
    if (!isEdit || !category) return new Set();
    return collectSubtreeIds(tree, category.id);
  }, [isEdit, category, tree]);

  const parentOptions = useMemo(
    () => flatCategories.filter((item) => !disallowedParentIds.has(item.id)),
    [flatCategories, disallowedParentIds]
  );

  const defaultParentName = useMemo(() => {
    if (!defaultParentId || isEdit) return '';
    const match = flatCategories.find((item) => item.id === Number(defaultParentId));
    return match ? match.path : '';
  }, [defaultParentId, isEdit, flatCategories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Category name must be at least 2 characters long.');
      return;
    }

    const payload = {
      name: trimmed,
      parentId: parentId ? Number(parentId) : null,
      isActive,
    };

    setIsSaving(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(formatApiError(err, 'Failed to save category.'));
    } finally {
      setIsSaving(false);
    }
  };

  const modalTitle = isEdit
    ? 'Edit Category'
    : defaultParentName
      ? 'Add Subcategory'
      : 'Add Category';

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSaving ? () => {} : onClose}
      title={modalTitle}
      size="sm"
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
            form="category-form"
            className="btn btn--primary"
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Category'}
          </button>
        </>
      }
    >
      <form id="category-form" className="event-form" onSubmit={handleSubmit}>
        {error ? (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        ) : null}

        {defaultParentName ? (
          <div className="alert alert--info">
            Adding inside: <strong>{defaultParentName}</strong>
          </div>
        ) : null}

        <div className="form-group">
          <label htmlFor="category-name" className="form-label">
            Category Name <span className="required-mark">*</span>
          </label>
          <input
            id="category-name"
            type="text"
            className="form-input"
            placeholder="e.g., Technology, Live Music"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="category-parent" className="form-label">
            Parent Category
          </label>
          <select
            id="category-parent"
            className="form-select"
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
          >
            <option value="">None (Root Category)</option>
            {parentOptions.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {`${'— '.repeat(item.depth)}${item.name}`}
              </option>
            ))}
          </select>
          <p className="form-hint">
            Leave as &ldquo;None&rdquo; for a top-level category, or pick any parent to nest it.
          </p>
        </div>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <span>Active (visible to users)</span>
        </label>
      </form>
    </Modal>
  );
}

export default CategoryFormModal;
