const express = require('express');
const {
  getCustomerOrders,
  createCustomerOrder,
  fulfillCustomerOrder,
} = require('../controllers/customerOrderController');

const router = express.Router();

router.route('/').get(getCustomerOrders).post(createCustomerOrder);
router.post('/:id/fulfill', fulfillCustomerOrder);

module.exports = router;
