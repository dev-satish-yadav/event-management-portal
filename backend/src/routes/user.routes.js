const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { validate } = require('../middlewares/validation.middleware');
const { createUserValidation, updateUserValidation } = require('../validations/user.validation');
const { paginationValidation, loginValidation, idParamValidation } = require('../validations/common.validation');
const { verifyUserToken } = require('../middlewares/user.middleware');
const { verifyAdminToken } = require('../middlewares/admin.middleware');

router.post('/create', createUserValidation, validate, userController.create);
router.post('/login', loginValidation, validate, userController.login);
router.post('/login-from-other-device', loginValidation, validate, userController.loginFromOtherDevice);
router.post('/logout', verifyUserToken, userController.logout);

// Admin read-only user list (excludes password hashes)
router.get('/admin/list', verifyAdminToken, paginationValidation, validate, userController.findAllForAdmin);

router.get('/list', verifyUserToken, paginationValidation, validate, userController.findAll);
router.get('/get/:id', verifyUserToken, idParamValidation, validate, userController.findOne);
router.patch('/update/:id', verifyUserToken, idParamValidation, updateUserValidation, validate, userController.update);

module.exports = router;
