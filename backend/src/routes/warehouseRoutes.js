const express = require('express');
const {
  getWarehouses,
  getWarehouseInventory,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
} = require('../controllers/warehouseController');

const router = express.Router();

router.route('/').get(getWarehouses).post(createWarehouse);
router.get('/:id/inventory', getWarehouseInventory);
router.route('/:id').put(updateWarehouse).delete(deleteWarehouse);

module.exports = router;
