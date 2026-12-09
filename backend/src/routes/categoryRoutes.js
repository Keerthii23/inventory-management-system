const express = require('express');
const { authorize, protect } = require('../middleware/authMiddleware');
const {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');

const router = express.Router();

router.route('/').get(getCategories).post(createCategory);
router
  .route('/:id')
  .get(getCategoryById)
  .put(updateCategory)
  .delete(protect, authorize('admin'), deleteCategory);

module.exports = router;
