const express = require('express');
const {
  stockIn,
  stockOut,
  adjustStock,
  getTransactions,
} = require('../controllers/stockController');

const router = express.Router();

router.post('/in', stockIn);
router.post('/out', stockOut);
router.post('/adjust', adjustStock);
router.get('/transactions', getTransactions);

module.exports = router;
