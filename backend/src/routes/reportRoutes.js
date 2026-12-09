const express = require('express');
const { getInventoryAnalytics } = require('../controllers/reportController');

const router = express.Router();

router.get('/analytics', getInventoryAnalytics);

module.exports = router;
