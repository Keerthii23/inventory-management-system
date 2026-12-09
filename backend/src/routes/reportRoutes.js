const express = require('express');
const {
  getInventoryAnalytics,
  getStockMovementReport,
  getInventoryValuationReport,
} = require('../controllers/reportController');

const router = express.Router();

router.get('/analytics', getInventoryAnalytics);
router.get('/stock-movement', getStockMovementReport);
router.get('/valuation', getInventoryValuationReport);

module.exports = router;
