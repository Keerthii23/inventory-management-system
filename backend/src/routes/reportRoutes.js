const express = require('express');
const {
  getInventoryAnalytics,
  getStockMovementReport,
  getInventoryValuationReport,
  getSupplierPerformanceReport,
  exportInventoryCsv,
} = require('../controllers/reportController');

const router = express.Router();

router.get('/analytics', getInventoryAnalytics);
router.get('/stock-movement', getStockMovementReport);
router.get('/valuation', getInventoryValuationReport);
router.get('/supplier-performance', getSupplierPerformanceReport);
router.get('/export/csv', exportInventoryCsv);

module.exports = router;
