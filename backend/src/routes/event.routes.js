const express = require('express');
const router = express.Router();
const eventController = require('../controllers/event.controller');
const { validate } = require('../middlewares/validation.middleware');
const { createEventValidation, updateEventValidation } = require('../validations/event.validation');
const { paginationValidation } = require('../validations/common.validation');
const { verifyAdminToken } = require('../middlewares/admin.middleware');
const { handleEventPhotosUpload } = require('../middlewares/upload.middleware');

router.post('/create', verifyAdminToken, handleEventPhotosUpload, createEventValidation, validate, eventController.create);
router.get('/list', verifyAdminToken, paginationValidation, validate, eventController.findAll);
router.get('/get/:id', verifyAdminToken, eventController.findOne);
router.patch('/update/:id', verifyAdminToken, handleEventPhotosUpload, updateEventValidation, validate, eventController.update);
router.delete('/delete/:id', verifyAdminToken, eventController.remove);

module.exports = router;
