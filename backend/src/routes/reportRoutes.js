const express = require('express');
const {
  getInventoryAnalytics,
  getStockMovementReport,
} = require('../controllers/reportController');

const router = express.Router();

router.get('/analytics', getInventoryAnalytics);
router.get('/stock-movement', getStockMovementReport);

module.exports = router;
