const express = require('express');
const { authorize, protect } = require('../middleware/authMiddleware');
const {
  getWarehouses,
  getWarehouseInventory,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
} = require('../controllers/warehouseController');

const router = express.Router();
router.use(protect);

router.route('/').get(getWarehouses).post(createWarehouse);
router.get('/:id/inventory', getWarehouseInventory);
router
  .route('/:id')
  .put(updateWarehouse)
  .delete(authorize('admin'), deleteWarehouse);

module.exports = router;
