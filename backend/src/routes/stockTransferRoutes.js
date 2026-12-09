const express = require('express');
const {
  getStockTransfers,
  createStockTransfer,
} = require('../controllers/stockTransferController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(getStockTransfers).post(createStockTransfer);

module.exports = router;
