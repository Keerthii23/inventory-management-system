const express = require('express');
const {
  getStockTransfers,
  createStockTransfer,
} = require('../controllers/stockTransferController');

const router = express.Router();

router.route('/').get(getStockTransfers).post(createStockTransfer);

module.exports = router;
