const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { validate } = require('../middlewares/validation.middleware');
const { idParamValidation } = require('../validations/common.validation');
const {
  createCategoryValidation,
  updateCategoryValidation
} = require('../validations/category.validation');
const { verifyAdminToken } = require('../middlewares/admin.middleware');
const { verifyUserToken } = require('../middlewares/user.middleware');

// User read-only active category tree
router.get('/user/tree', verifyUserToken, categoryController.getUserTree);

// Admin nested category CRUD
router.get('/tree', verifyAdminToken, categoryController.getTree);
router.post('/create', verifyAdminToken, createCategoryValidation, validate, categoryController.create);
router.get('/get/:id', verifyAdminToken, idParamValidation, validate, categoryController.findOne);
router.patch('/update/:id', verifyAdminToken, idParamValidation, updateCategoryValidation, validate, categoryController.update);
router.delete('/delete/:id', verifyAdminToken, idParamValidation, validate, categoryController.remove);

module.exports = router;
