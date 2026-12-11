const express = require('express');
const {
  getCustomerOrders,
  createCustomerOrder,
  fulfillCustomerOrder,
} = require('../controllers/customerOrderController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(getCustomerOrders).post(createCustomerOrder);
router.post('/:id/fulfill', fulfillCustomerOrder);

module.exports = router;
