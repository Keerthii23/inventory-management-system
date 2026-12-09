const express = require('express');
const { authorize, protect } = require('../middleware/authMiddleware');
const {
  stockIn,
  stockOut,
  adjustStock,
  getTransactions,
} = require('../controllers/stockController');

const router = express.Router();
router.use(protect);

router.post('/in', stockIn);
router.post('/out', stockOut);
router.post('/adjust', authorize('admin'), adjustStock);
router.get('/transactions', getTransactions);

module.exports = router;
