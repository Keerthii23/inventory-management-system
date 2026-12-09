const express = require('express');
const { authorize, protect } = require('../middleware/authMiddleware');
const {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require('../controllers/supplierController');

const router = express.Router();
router.use(protect);

router.route('/').get(getSuppliers).post(createSupplier);
router
  .route('/:id')
  .get(getSupplierById)
  .put(updateSupplier)
  .delete(authorize('admin'), deleteSupplier);

module.exports = router;
