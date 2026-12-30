const express = require('express');
const router = express.Router();

const userRoutes = require('./user.routes');
const adminRoutes = require('./admin.routes');
const eventRoutes = require('./event.routes');

router.use('/user', userRoutes);
router.use('/admin', adminRoutes);
router.use('/event', eventRoutes);

module.exports = router;
