const eventService = require('../services/event.service');
const { removeUploadedEventPhoto } = require('../middlewares/upload.middleware');

const getBaseUrl = (req) => {
  if (process.env.BASE_URL) {
    return process.env.BASE_URL.replace(/\/+$/, '');
  }
  return `${req.protocol}://${req.get('host')}`;
};

const cleanupRequestUploads = (files = []) => {
  files.forEach((file) => removeUploadedEventPhoto(file.filename));
};

class EventController {
  async create(req, res) {
    try {
      const eventData = {
        ...req.body,
        userId: req.user ? req.user.id : null,
        adminId: req.admin ? req.admin.id : null
      };
      const event = await eventService.create(eventData, req.files || [], getBaseUrl(req));
      res.status(201).json({ success: true, data: event });
    } catch (error) {
      cleanupRequestUploads(req.files);
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async findAll(req, res) {
    try {
      const result = await eventService.findAll(req.query, getBaseUrl(req));
      res.status(200).json({ success: true, ...result });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async findOne(req, res) {
    try {
      const event = await eventService.findOne(req.params.id, getBaseUrl(req));
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
      res.status(200).json({ success: true, data: event });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async findAllForUser(req, res) {
    try {
      const result = await eventService.findAllForUser(
        req.query,
        getBaseUrl(req),
        req.user?.id || null
      );
      res.status(200).json({ success: true, ...result });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async findOneForUser(req, res) {
    try {
      const event = await eventService.findOneForUser(
        req.params.id,
        getBaseUrl(req),
        req.user?.id || null
      );
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
      res.status(200).json({ success: true, data: event });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async removeForUser(req, res) {
    try {
      const result = await eventService.removeForUser(req.params.id, req.user.id);
      if (result.status === 'not_found') {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }
      if (result.status === 'forbidden') {
        return res.status(403).json({
          success: false,
          message: 'You can only delete events you created'
        });
      }
      res.status(200).json({ success: true, message: 'Event deleted successfully' });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async update(req, res) {
    try {
      const event = await eventService.update(
        req.params.id,
        req.body,
        req.files || [],
        getBaseUrl(req)
      );
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
      res.status(200).json({ success: true, data: event });
    } catch (error) {
      cleanupRequestUploads(req.files);
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async remove(req, res) {
    try {
      const deleteType = req.query.type || req.body?.type || 'temporary';
      if (deleteType !== 'temporary' && deleteType !== 'permanent') {
        return res.status(400).json({
          success: false,
          message: 'Delete type must be either temporary or permanent'
        });
      }

      const result = await eventService.remove(req.params.id, deleteType);
      if (!result.deleted) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }

      res.status(200).json({
        success: true,
        permanent: result.permanent,
        message: result.permanent
          ? 'Event permanently deleted successfully'
          : 'Event moved to trash successfully'
      });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async restore(req, res) {
    try {
      const event = await eventService.restore(req.params.id, getBaseUrl(req));
      if (!event) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }
      res.status(200).json({
        success: true,
        message: 'Event restored successfully',
        data: event
      });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }
}

module.exports = new EventController();
