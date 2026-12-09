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
  bulkImportProducts,
} = require('../controllers/productController');

const router = express.Router();
router.use(protect);

router.route('/').get(getProducts).post(createProduct);
router.post('/bulk-import', authorize('admin'), bulkImportProducts);
router.get('/low-stock', getLowStockProducts);
router.get('/expiring', getExpiringProducts);
router.get('/barcode/:code', getProductByBarcode);
router
  .route('/:id')
  .get(getProductById)
  .put(updateProduct)
  .delete(authorize('admin'), deleteProduct);

module.exports = router;
