const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * @desc    Get all categories
 * @route   GET /api/categories
 */
async function getCategories(req, res, next) {
  try {
    const categories = await Category.find().sort({ name: 1 });
    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Get category by ID
 * @route   GET /api/categories/:id
 */
async function getCategoryById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID',
      });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Create a new category
 * @route   POST /api/categories
 */
async function createCategory(req, res, next) {
  try {
    const name = req.body.name ? String(req.body.name).trim() : '';
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required',
      });
    }

    const existing = await Category.findOne({
      name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
      });
    }

    const category = await Category.create({
      name,
      description: req.body.description ? String(req.body.description).trim() : '',
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
      });
    }
    return next(error);
  }
}

/**
 * @desc    Update a category
 * @route   PUT /api/categories/:id
 */
async function updateCategory(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID',
      });
    }

    const name = req.body.name ? String(req.body.name).trim() : '';
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required',
      });
    }

    const duplicate = await Category.findOne({
      _id: { $ne: req.params.id },
      name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
      });
    }

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      {
        name,
        description: req.body.description ? String(req.body.description).trim() : '',
      },
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
      });
    }
    return next(error);
  }
}

/**
 * @desc    Delete a category (blocked if associated with products)
 * @route   DELETE /api/categories/:id
 */
async function deleteCategory(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID',
      });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    const inUse = await Product.exists({ category: category.name });
    if (inUse) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete category because it is associated with existing products',
      });
    }

    await category.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
      data: category,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
