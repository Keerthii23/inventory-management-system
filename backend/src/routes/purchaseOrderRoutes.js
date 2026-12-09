const express = require('express');
const {
  getPurchaseOrders,
  createPurchaseOrder,
  markPurchaseOrderOrdered,
  receivePurchaseOrder,
  cancelPurchaseOrder,
  createGoodsReceipt,
  getGoodsReceipts,
} = require('../controllers/purchaseOrderController');

const router = express.Router();

router.route('/').get(getPurchaseOrders).post(createPurchaseOrder);
router.get('/goods-receipts', getGoodsReceipts);
router.post('/:id/order', markPurchaseOrderOrdered);
router.post('/:id/receive', receivePurchaseOrder);
router.post('/:id/goods-receipt', createGoodsReceipt);
router.post('/:id/cancel', cancelPurchaseOrder);

module.exports = router;
