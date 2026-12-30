const path = require('path');
const { Op } = require('sequelize');
const Event = require('../models/event.model');
const User = require('../models/user.model');
const Admin = require('../models/admin.model');
const Category = require('../models/category.model');
const { sortFilterPagination } = require('../utils/pagination');
const { removeUploadedEventPhoto } = require('../middlewares/upload.middleware');

const creatorInclude = [
  {
    model: User,
    as: 'creator',
    attributes: ['id', 'name', 'email']
  },
  {
    model: Admin,
    as: 'adminCreator',
    attributes: ['id', 'name', 'email', 'role']
  },
  {
    model: Category,
    as: 'categoryInfo',
    attributes: ['id', 'name', 'parentId']
  }
];

const parseBoolean = (value) => value === true || value === 'true';

const parsePhotosArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const parsePhotosInput = (value) => {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  }
  return [];
};

const toPhotoFilename = (value) => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return path.basename(parsed.pathname);
    } catch {
      return '';
    }
  }
  return path.basename(trimmed);
};

const normalizePhotoFilenames = (photos = []) =>
  photos.map(toPhotoFilename).filter(Boolean);

const formatEventPhotos = (event, baseUrl) => {
  if (!event) return event;
  const plain = typeof event.toJSON === 'function' ? event.toJSON() : { ...event };
  const photos = parsePhotosArray(plain.photos);
  const normalizedBase = (baseUrl || '').replace(/\/+$/, '');

  plain.photos = photos
    .map(toPhotoFilename)
    .filter(Boolean)
    .map((fileName) => `${normalizedBase}/uploads/events/${fileName}`);

  if (plain.publishAt) {
    plain.isPublished = new Date(plain.publishAt).getTime() <= Date.now();
  }

  return plain;
};

const resolveCategoryFilterIds = async (categoryId) => {
  const targetId = Number(categoryId);
  if (!Number.isInteger(targetId) || targetId < 1) return [];

  const allCategories = await Category.findAll({
    attributes: ['id', 'parentId'],
    raw: true
  });

  const childrenMap = new Map();
  allCategories.forEach((cat) => {
    const key = cat.parentId ?? null;
    if (!childrenMap.has(key)) childrenMap.set(key, []);
    childrenMap.get(key).push(cat.id);
  });

  const result = [targetId];
  const stack = [...(childrenMap.get(targetId) || [])];
  const visited = new Set([targetId]);

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    result.push(currentId);
    stack.push(...(childrenMap.get(currentId) || []));
  }

  return result;
};

const resolveCategoryPayload = async ({ categoryId, category }) => {
  if (categoryId !== undefined && categoryId !== null && categoryId !== '') {
    const found = await Category.findByPk(Number(categoryId));
    if (!found) {
      throw new Error('Selected category does not exist');
    }
    return { categoryId: found.id, category: found.name };
  }

  if (typeof category === 'string' && category.trim() !== '') {
    const trimmed = category.trim();
    const matched = await Category.findOne({ where: { name: trimmed } });
    return {
      categoryId: matched ? matched.id : null,
      category: matched ? matched.name : trimmed
    };
  }

  return null;
};

const formatEventForUser = (event, baseUrl, currentUserId = null) => {
  const plain = formatEventPhotos(event, baseUrl);
  if (!plain) return plain;
  const isOwner = Boolean(currentUserId && plain.userId && Number(plain.userId) === Number(currentUserId));
  delete plain.userId;
  plain.isOwner = isOwner;
  return plain;
};

class EventService {
  async create(data, uploadedFiles = [], baseUrl = '') {
    const uploadedFilenames = uploadedFiles.map((file) => file.filename);
    const bodyPhotos = normalizePhotoFilenames(parsePhotosInput(data.photos) || []);
    const resolvedCategory = await resolveCategoryPayload({
      categoryId: data.categoryId,
      category: data.category
    });

    if (!resolvedCategory) {
      throw new Error('Category is required');
    }

    const payload = {
      title: data.title,
      description: data.description,
      category: resolvedCategory.category,
      categoryId: resolvedCategory.categoryId,
      photos: [...bodyPhotos, ...uploadedFilenames],
      publishAt: data.publishAt,
      userId: data.userId ?? null,
      adminId: data.adminId ?? null
    };

    if (data.isActive !== undefined) {
      payload.isActive = parseBoolean(data.isActive);
    }

    const event = await Event.create(payload);
    return this.findOne(event.id, baseUrl);
  }

  async findAll(query = {}, baseUrl = '') {
    const {
      page,
      limit,
      sort,
      sort_type,
      category,
      categoryId,
      isActive,
      publishStatus,
      userId,
      adminId,
      deleted
    } = query;
    const sortData = {
      id: 'id',
      title: 'title',
      category: 'category',
      publishAt: 'publishAt',
      createdAt: 'createdAt',
      deletedAt: 'deletedAt'
    };

    const showTrash = deleted === true || deleted === 'true' || deleted === 'only';
    const filters = {};
    if (categoryId !== undefined && categoryId !== '') {
      const ids = await resolveCategoryFilterIds(categoryId);
      if (ids.length > 0) filters.categoryId = { [Op.in]: ids };
    } else if (category !== undefined && category !== '') {
      filters.category = category;
    }
    if (userId !== undefined && userId !== '') filters.userId = userId;
    if (adminId !== undefined && adminId !== '') filters.adminId = adminId;
    if (isActive !== undefined && isActive !== '') filters.isActive = parseBoolean(isActive);
    if (publishStatus === 'published') {
      filters.publishAt = { [Op.lte]: new Date() };
    } else if (publishStatus === 'not_published' || publishStatus === 'waiting') {
      filters.publishAt = { [Op.gt]: new Date() };
    }
    if (showTrash) {
      filters.deletedAt = { [Op.ne]: null };
    }

    const totalRecord = await Event.count({ where: filters, paranoid: !showTrash });
    const pagination = sortFilterPagination(
      page,
      limit,
      totalRecord,
      sortData,
      showTrash && !sort ? 'deletedAt' : sort,
      sort_type || (showTrash && !sort ? 'desc' : undefined)
    );

    const rows = await Event.findAll({
      where: filters,
      paranoid: !showTrash,
      include: creatorInclude,
      order: pagination.sort,
      offset: pagination.start_from,
      limit: pagination.per_page
    });

    return {
      data: rows.map((row) => formatEventPhotos(row, baseUrl)),
      total_count: totalRecord,
      prev_enable: pagination.prev_enable,
      next_enable: pagination.next_enable,
      total_pages: pagination.total_pages,
      per_page: pagination.per_page,
      page: pagination.page
    };
  }

  async findOne(id, baseUrl = '') {
    const event = await Event.findByPk(id, {
      paranoid: false,
      include: creatorInclude
    });
    return formatEventPhotos(event, baseUrl);
  }

  async findAllForUser(query = {}, baseUrl = '', currentUserId = null) {
    const { page, limit, sort, sort_type, category, categoryId, search, mine } = query;
    const sortData = {
      id: 'id',
      title: 'title',
      category: 'category',
      publishAt: 'publishAt',
      createdAt: 'createdAt'
    };

    const isMine = mine === true || mine === 'true';
    const filters = isMine && currentUserId
      ? { userId: Number(currentUserId), isActive: true }
      : { isActive: true, publishAt: { [Op.lte]: new Date() } };

    if (categoryId !== undefined && categoryId !== '') {
      const ids = await resolveCategoryFilterIds(categoryId);
      if (ids.length > 0) filters.categoryId = { [Op.in]: ids };
    } else if (category !== undefined && category !== '') {
      filters.category = category;
    }

    if (typeof search === 'string' && search.trim() !== '') {
      const pattern = `%${search.trim()}%`;
      filters[Op.or] = [
        { title: { [Op.like]: pattern } },
        { description: { [Op.like]: pattern } }
      ];
    }

    const totalRecord = await Event.count({ where: filters });
    const pagination = sortFilterPagination(
      page,
      limit,
      totalRecord,
      sortData,
      sort || 'publishAt',
      sort_type || 'desc'
    );

    const rows = await Event.findAll({
      where: filters,
      attributes: [
        'id',
        'title',
        'description',
        'category',
        'categoryId',
        'userId',
        'photos',
        'publishAt',
        'createdAt',
        'updatedAt'
      ],
      order: pagination.sort,
      offset: pagination.start_from,
      limit: pagination.per_page
    });

    return {
      data: rows.map((row) => formatEventForUser(row, baseUrl, currentUserId)),
      total_count: totalRecord,
      prev_enable: pagination.prev_enable,
      next_enable: pagination.next_enable,
      total_pages: pagination.total_pages,
      per_page: pagination.per_page,
      page: pagination.page
    };
  }

  async findOneForUser(id, baseUrl = '', currentUserId = null) {
    const where = currentUserId
      ? {
          id,
          isActive: true,
          [Op.or]: [
            { publishAt: { [Op.lte]: new Date() } },
            { userId: Number(currentUserId) }
          ]
        }
      : {
          id,
          isActive: true,
          publishAt: { [Op.lte]: new Date() }
        };

    const event = await Event.findOne({
      where,
      attributes: [
        'id',
        'title',
        'description',
        'category',
        'categoryId',
        'userId',
        'photos',
        'publishAt',
        'createdAt',
        'updatedAt'
      ]
    });
    return formatEventForUser(event, baseUrl, currentUserId);
  }

  async removeForUser(id, currentUserId) {
    const existingEvent = await Event.findByPk(id);
    if (!existingEvent) {
      return { status: 'not_found' };
    }
    if (!existingEvent.userId || Number(existingEvent.userId) !== Number(currentUserId)) {
      return { status: 'forbidden' };
    }
    await Event.destroy({ where: { id } });
    return { status: 'deleted' };
  }

  async update(id, data, uploadedFiles = [], baseUrl = '') {
    const uploadedFilenames = uploadedFiles.map((file) => file.filename);
    const existingEvent = await Event.findByPk(id);

    if (!existingEvent) {
      uploadedFilenames.forEach(removeUploadedEventPhoto);
      return null;
    }

    const { title, description, category, categoryId, publishAt, photos, isActive } = data;
    const updateData = {};

    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (categoryId !== undefined || category !== undefined) {
      const resolvedCategory = await resolveCategoryPayload({ categoryId, category });
      if (resolvedCategory) {
        updateData.categoryId = resolvedCategory.categoryId;
        updateData.category = resolvedCategory.category;
      }
    }
    if (publishAt !== undefined) updateData.publishAt = publishAt;
    if (isActive !== undefined) updateData.isActive = parseBoolean(isActive);

    if (photos !== undefined || uploadedFilenames.length > 0) {
      const existingFilenames = normalizePhotoFilenames(parsePhotosArray(existingEvent.photos));
      const baseFilenames =
        photos !== undefined
          ? normalizePhotoFilenames(parsePhotosInput(photos))
          : existingFilenames;
      const nextFilenames = [...baseFilenames, ...uploadedFilenames];

      existingFilenames
        .filter((fileName) => !nextFilenames.includes(fileName))
        .forEach(removeUploadedEventPhoto);

      updateData.photos = nextFilenames;
    }

    await Event.update(updateData, { where: { id } });
    return this.findOne(id, baseUrl);
  }

  async remove(id, type = 'temporary') {
    const normalizedType = type === 'permanent' ? 'permanent' : 'temporary';
    const existingEvent = await Event.findByPk(id, { paranoid: false });
    if (!existingEvent) {
      return { deleted: 0, permanent: normalizedType === 'permanent' };
    }

    if (normalizedType === 'permanent') {
      const deleted = await Event.destroy({ where: { id }, force: true });
      if (deleted) {
        normalizePhotoFilenames(parsePhotosArray(existingEvent.photos)).forEach(
          removeUploadedEventPhoto
        );
      }
      return { deleted, permanent: true };
    }

    if (existingEvent.deletedAt) {
      throw new Error('Event is already temporarily deleted');
    }

    const deleted = await Event.destroy({ where: { id } });
    return { deleted, permanent: false };
  }

  async restore(id, baseUrl = '') {
    const existingEvent = await Event.findByPk(id, { paranoid: false });
    if (!existingEvent) {
      return null;
    }

    if (existingEvent.deletedAt) {
      await existingEvent.restore();
    }

    return this.findOne(id, baseUrl);
  }
}

module.exports = new EventService();
