const { Op, fn, col } = require('sequelize');
const Category = require('../models/category.model');
const Event = require('../models/event.model');

const normalizeParentId = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const collectDescendantIds = (categories, rootId) => {
  const childrenMap = new Map();
  categories.forEach((cat) => {
    const key = cat.parentId ?? null;
    if (!childrenMap.has(key)) childrenMap.set(key, []);
    childrenMap.get(key).push(cat.id);
  });

  const result = [];
  const stack = [...(childrenMap.get(rootId) || [])];
  const visited = new Set([rootId]);

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    result.push(currentId);
    const nextChildren = childrenMap.get(currentId) || [];
    stack.push(...nextChildren);
  }

  return result;
};

const buildCategoryTreeAndFlat = (plainCategories, eventCountsMap = null) => {
  const nodesMap = new Map();

  plainCategories.forEach((cat) => {
    nodesMap.set(cat.id, {
      id: cat.id,
      name: cat.name,
      parentId: cat.parentId ?? null,
      isActive: cat.isActive,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
      eventCount: eventCountsMap ? (eventCountsMap.get(cat.id) || 0) : undefined,
      children: []
    });
  });

  const roots = [];
  nodesMap.forEach((node) => {
    if (node.parentId && nodesMap.has(node.parentId)) {
      nodesMap.get(node.parentId).children.push(node);
    } else if (!node.parentId) {
      roots.push(node);
    }
  });

  const sortNodes = (nodes) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name));
    nodes.forEach((node) => sortNodes(node.children));
  };
  sortNodes(roots);

  const flat = [];
  const flatten = (nodes, depth = 0, parentPath = '') => {
    nodes.forEach((node) => {
      const path = parentPath ? `${parentPath} > ${node.name}` : node.name;
      flat.push({
        id: node.id,
        name: node.name,
        parentId: node.parentId,
        isActive: node.isActive,
        depth,
        path,
        childCount: node.children.length,
        ...(eventCountsMap ? { eventCount: node.eventCount } : {})
      });
      flatten(node.children, depth + 1, path);
    });
  };
  flatten(roots);

  return { tree: roots, flat };
};

class CategoryService {
  async _ensureNoDuplicateSibling(name, parentId, excludeId = null) {
    const where = {
      parentId,
      name: name.trim()
    };
    if (excludeId !== null) {
      where.id = { [Op.ne]: excludeId };
    }
    const existing = await Category.findOne({ where });
    if (existing) {
      throw new Error(
        parentId
          ? `A subcategory named "${name.trim()}" already exists under this parent`
          : `A root category named "${name.trim()}" already exists`
      );
    }
  }

  async getTree({ activeOnly = false, includeCounts = false } = {}) {
    const where = activeOnly ? { isActive: true } : {};
    const rows = await Category.findAll({
      where,
      order: [['name', 'ASC']]
    });
    const plainCategories = rows.map((row) => row.toJSON());

    let eventCountsMap = null;
    if (includeCounts) {
      const counts = await Event.findAll({
        attributes: ['categoryId', [fn('COUNT', col('id')), 'count']],
        where: { categoryId: { [Op.ne]: null } },
        group: ['categoryId'],
        raw: true
      });
      eventCountsMap = new Map(
        counts.map((item) => [Number(item.categoryId), Number(item.count)])
      );
    }

    const { tree, flat } = buildCategoryTreeAndFlat(plainCategories, eventCountsMap);
    return {
      tree,
      flat,
      total_count: plainCategories.length,
      root_count: tree.length
    };
  }

  async findOne(id) {
    return Category.findByPk(id, {
      include: [
        { model: Category, as: 'parent', attributes: ['id', 'name', 'parentId'] },
        { model: Category, as: 'children', attributes: ['id', 'name', 'parentId', 'isActive'] }
      ]
    });
  }

  async create(data) {
    const name = data.name.trim();
    const parentId = normalizeParentId(data.parentId);

    if (parentId !== null) {
      const parent = await Category.findByPk(parentId);
      if (!parent) {
        throw new Error('Selected parent category does not exist');
      }
    }

    await this._ensureNoDuplicateSibling(name, parentId);

    const payload = {
      name,
      parentId,
      isActive: data.isActive === undefined ? true : data.isActive === true || data.isActive === 'true'
    };

    const category = await Category.create(payload);
    return this.findOne(category.id);
  }

  async update(id, data) {
    const categoryId = Number(id);
    const existing = await Category.findByPk(categoryId);
    if (!existing) {
      return null;
    }

    const nextName = data.name !== undefined ? data.name.trim() : existing.name;
    const hasParentUpdate = data.parentId !== undefined;
    const nextParentId = hasParentUpdate ? normalizeParentId(data.parentId) : existing.parentId;

    if (nextParentId !== null) {
      if (nextParentId === categoryId) {
        throw new Error('A category cannot be its own parent');
      }
      const parent = await Category.findByPk(nextParentId);
      if (!parent) {
        throw new Error('Selected parent category does not exist');
      }

      const allCategories = await Category.findAll({
        attributes: ['id', 'parentId'],
        raw: true
      });
      const descendantIds = collectDescendantIds(allCategories, categoryId);
      if (descendantIds.includes(nextParentId)) {
        throw new Error('Cannot move a category inside one of its own subcategories');
      }
    }

    await this._ensureNoDuplicateSibling(nextName, nextParentId, categoryId);

    const updateData = {
      name: nextName,
      parentId: nextParentId
    };
    if (data.isActive !== undefined) {
      updateData.isActive = data.isActive === true || data.isActive === 'true';
    }

    await Category.update(updateData, { where: { id: categoryId } });

    if (nextName !== existing.name) {
      await Event.update(
        { category: nextName },
        { where: { categoryId }, paranoid: false }
      );
    }

    return this.findOne(categoryId);
  }

  async remove(id) {
    const categoryId = Number(id);
    const existing = await Category.findByPk(categoryId);
    if (!existing) {
      return 0;
    }

    const childCount = await Category.count({ where: { parentId: categoryId } });
    if (childCount > 0) {
      throw new Error(
        `Cannot delete "${existing.name}" because it has ${childCount} subcategory(ies). Delete or move them first.`
      );
    }

    const eventCount = await Event.count({
      where: { categoryId },
      paranoid: false
    });
    if (eventCount > 0) {
      throw new Error(
        `Cannot delete "${existing.name}" because it is assigned to ${eventCount} event(s).`
      );
    }

    return Category.destroy({ where: { id: categoryId } });
  }

  async getCategoryAndDescendantIds(categoryId) {
    const targetId = Number(categoryId);
    if (!Number.isInteger(targetId) || targetId < 1) return [];
    const allCategories = await Category.findAll({
      attributes: ['id', 'parentId'],
      raw: true
    });
    const descendantIds = collectDescendantIds(allCategories, targetId);
    return [targetId, ...descendantIds];
  }
}

module.exports = new CategoryService();
