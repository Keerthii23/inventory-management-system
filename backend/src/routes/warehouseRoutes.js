const express = require('express');
const {
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
} = require('../controllers/warehouseController');

const router = express.Router();

router.route('/').get(getWarehouses).post(createWarehouse);
router.route('/:id').put(updateWarehouse).delete(deleteWarehouse);

module.exports = router;
