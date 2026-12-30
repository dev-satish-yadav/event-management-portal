const express = require('express');
const router = express.Router();

const userRoutes = require('./user.routes');
const adminRoutes = require('./admin.routes');
const eventRoutes = require('./event.routes');
const categoryRoutes = require('./category.routes');

router.use('/user', userRoutes);
router.use('/admin', adminRoutes);
router.use('/event', eventRoutes);
router.use('/category', categoryRoutes);

module.exports = router;
