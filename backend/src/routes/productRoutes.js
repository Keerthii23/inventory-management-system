const express = require('express');
const {
  getProducts,
  getLowStockProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');

const router = express.Router();

router.route('/').get(getProducts).post(createProduct);
router.get('/low-stock', getLowStockProducts);
router.route('/:id').get(getProductById).put(updateProduct).delete(deleteProduct);

module.exports = router;
