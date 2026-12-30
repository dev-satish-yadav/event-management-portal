const express = require('express');
const router = express.Router();
const eventController = require('../controllers/event.controller');
const { validate } = require('../middlewares/validation.middleware');
const { createEventValidation, updateEventValidation } = require('../validations/event.validation');
const { paginationValidation, idParamValidation } = require('../validations/common.validation');
const { verifyAdminToken } = require('../middlewares/admin.middleware');
const { verifyUserToken } = require('../middlewares/user.middleware');
const { handleEventPhotosUpload } = require('../middlewares/upload.middleware');

// User-facing event routes (view published events + create/delete own events)
router.get('/user/list', verifyUserToken, paginationValidation, validate, eventController.findAllForUser);
router.get('/user/get/:id', verifyUserToken, idParamValidation, validate, eventController.findOneForUser);
router.post('/user/create', verifyUserToken, handleEventPhotosUpload, createEventValidation, validate, eventController.create);
router.delete('/user/delete/:id', verifyUserToken, idParamValidation, validate, eventController.removeForUser);

// Admin CRUD routes
router.post('/create', verifyAdminToken, handleEventPhotosUpload, createEventValidation, validate, eventController.create);
router.get('/list', verifyAdminToken, paginationValidation, validate, eventController.findAll);
router.get('/get/:id', verifyAdminToken, idParamValidation, validate, eventController.findOne);
router.patch('/update/:id', verifyAdminToken, idParamValidation, handleEventPhotosUpload, updateEventValidation, validate, eventController.update);
router.patch('/restore/:id', verifyAdminToken, idParamValidation, validate, eventController.restore);
router.delete('/delete/:id', verifyAdminToken, idParamValidation, validate, eventController.remove);

module.exports = router;
