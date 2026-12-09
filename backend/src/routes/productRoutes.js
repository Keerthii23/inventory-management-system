const express = require('express');
const { authorize, protect } = require('../middleware/authMiddleware');
const {
  getProducts,
  getLowStockProducts,
  getExpiringProducts,
  getProductByBarcode,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');

const router = express.Router();

router.route('/').get(getProducts).post(createProduct);
router.get('/low-stock', getLowStockProducts);
router.get('/expiring', getExpiringProducts);
router.get('/barcode/:code', getProductByBarcode);
router
  .route('/:id')
  .get(getProductById)
  .put(updateProduct)
  .delete(protect, authorize('admin'), deleteProduct);

module.exports = router;
