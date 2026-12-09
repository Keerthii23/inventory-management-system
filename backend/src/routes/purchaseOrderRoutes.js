const express = require('express');
const {
  getPurchaseOrders,
  createPurchaseOrder,
  markPurchaseOrderOrdered,
  receivePurchaseOrder,
  cancelPurchaseOrder,
} = require('../controllers/purchaseOrderController');

const router = express.Router();

router.route('/').get(getPurchaseOrders).post(createPurchaseOrder);
router.post('/:id/order', markPurchaseOrderOrdered);
router.post('/:id/receive', receivePurchaseOrder);
router.post('/:id/cancel', cancelPurchaseOrder);

module.exports = router;
