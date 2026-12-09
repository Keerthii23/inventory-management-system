const express = require('express');
const {
  getPurchaseOrders,
  createPurchaseOrder,
  markPurchaseOrderOrdered,
  receivePurchaseOrder,
  cancelPurchaseOrder,
  createGoodsReceipt,
  getGoodsReceipts,
  getReorderSuggestions,
} = require('../controllers/purchaseOrderController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(getPurchaseOrders).post(createPurchaseOrder);
router.get('/goods-receipts', getGoodsReceipts);
router.get('/reorder-suggestions', getReorderSuggestions);
router.post('/:id/order', markPurchaseOrderOrdered);
router.post('/:id/receive', receivePurchaseOrder);
router.post('/:id/goods-receipt', createGoodsReceipt);
router.post('/:id/cancel', cancelPurchaseOrder);

module.exports = router;
