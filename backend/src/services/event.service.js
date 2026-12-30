const path = require('path');
const { Op } = require('sequelize');
const Event = require('../models/event.model');
const User = require('../models/user.model');
const Admin = require('../models/admin.model');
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

  return plain;
};

class EventService {
  async create(data, uploadedFiles = [], baseUrl = '') {
    const uploadedFilenames = uploadedFiles.map((file) => file.filename);
    const bodyPhotos = normalizePhotoFilenames(parsePhotosInput(data.photos) || []);

    const payload = {
      title: data.title,
      description: data.description,
      category: data.category,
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
    const { page, limit, sort, sort_type, category, isActive, userId, adminId, deleted } = query;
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
    if (category !== undefined && category !== '') filters.category = category;
    if (userId !== undefined && userId !== '') filters.userId = userId;
    if (adminId !== undefined && adminId !== '') filters.adminId = adminId;
    if (isActive !== undefined && isActive !== '') filters.isActive = parseBoolean(isActive);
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

  async findAllForUser(query = {}, baseUrl = '') {
    const { page, limit, sort, sort_type, category, search } = query;
    const sortData = {
      id: 'id',
      title: 'title',
      category: 'category',
      publishAt: 'publishAt',
      createdAt: 'createdAt'
    };

    const filters = {
      isActive: true,
      publishAt: { [Op.lte]: new Date() }
    };

    if (category !== undefined && category !== '') {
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
      attributes: ['id', 'title', 'description', 'category', 'photos', 'publishAt', 'createdAt', 'updatedAt'],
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

  async findOneForUser(id, baseUrl = '') {
    const event = await Event.findOne({
      where: {
        id,
        isActive: true,
        publishAt: { [Op.lte]: new Date() }
      },
      attributes: ['id', 'title', 'description', 'category', 'photos', 'publishAt', 'createdAt', 'updatedAt']
    });
    return formatEventPhotos(event, baseUrl);
  }

  async update(id, data, uploadedFiles = [], baseUrl = '') {
    const uploadedFilenames = uploadedFiles.map((file) => file.filename);
    const existingEvent = await Event.findByPk(id);

    if (!existingEvent) {
      uploadedFilenames.forEach(removeUploadedEventPhoto);
      return null;
    }

    const { title, description, category, publishAt, photos, isActive } = data;
    const updateData = {};

    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (category !== undefined) updateData.category = category;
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
