const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const Warehouse = require('../models/Warehouse');
const { recordAudit } = require('../utils/auditHelper');
const { escapeRegex, isValidObjectId } = require('../utils/validators');
const { validateProductPriceRange } = require('../utils/productQueryValidation');

async function resolveWarehouseFields(body) {
  if (!body.warehouseId) return { warehouseId: null };
  if (!isValidObjectId(body.warehouseId)) {
    const error = new Error('Invalid warehouse ID');
    error.statusCode = 400;
    throw error;
  }
  const warehouse = await Warehouse.findById(body.warehouseId);
  if (!warehouse) {
    const error = new Error('Selected warehouse not found');
    error.statusCode = 404;
    throw error;
  }
  return { warehouseId: warehouse._id };
}

function pickProductFields(body, fields) {
  return Object.fromEntries(
    fields
      .filter((field) => Object.prototype.hasOwnProperty.call(body, field))
      .map((field) => [field, body[field]])
  );
}

const CREATE_PRODUCT_FIELDS = [
  'name',
  'sku',
  'description',
  'category',
  'price',
  'quantity',
  'reorderLevel',
  'unit',
  'expiryDate',
  'batchNumber',
  'lotNumber',
  'barcode',
  'imageUrl',
];

const UPDATE_PRODUCT_FIELDS = [
  'name',
  'sku',
  'description',
  'category',
  'supplier',
  'price',
  'reorderLevel',
  'unit',
  'expiryDate',
  'batchNumber',
  'lotNumber',
  'barcode',
  'imageUrl',
];

async function resolveSupplierFields(body) {
  if (!body.supplierId) {
    return {
      supplierId: null,
      supplier: body.supplier ? String(body.supplier).trim() : '',
    };
  }
  if (!isValidObjectId(body.supplierId)) {
    const err = new Error('Invalid supplier ID');
    err.statusCode = 400;
    throw err;
  }
  const supplierDoc = await Supplier.findById(body.supplierId);
  if (!supplierDoc) {
    const err = new Error('Selected supplier not found');
    err.statusCode = 404;
    throw err;
  }
  return {
    supplierId: supplierDoc._id,
    supplier: supplierDoc.name,
  };
}

/**
 * @desc    Get all products
 * @route   GET /api/products
 */
async function getProducts(req, res, next) {
  try {
    const {
      search,
      category,
      supplierId,
      warehouseId,
      stockStatus,
      minPrice,
      maxPrice,
      sortBy,
      sortOrder,
    } = req.query;
    const priceRangeError = validateProductPriceRange({ minPrice, maxPrice });
    if (priceRangeError) {
      return res.status(400).json({ success: false, message: priceRangeError });
    }

    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { name: regex },
        { sku: regex },
        { description: regex },
        { barcode: regex },
      ];
    }

    if (category && String(category).trim()) {
      filter.category = String(category).trim();
    }

    if (supplierId && isValidObjectId(supplierId)) {
      filter.supplierId = supplierId;
    }

    if (warehouseId && isValidObjectId(warehouseId)) {
      filter.warehouseId = warehouseId;
    }

    if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      filter.price = { ...filter.price, $gte: Number(minPrice) };
    }

    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      filter.price = { ...filter.price, $lte: Number(maxPrice) };
    }

    if (stockStatus === 'out_of_stock') {
      filter.quantity = { $lte: 0 };
    } else if (stockStatus === 'low_stock') {
      filter.$expr = {
        $and: [
          { $gt: ['$quantity', 0] },
          { $lte: ['$quantity', '$reorderLevel'] },
        ],
      };
    } else if (stockStatus === 'in_stock') {
      filter.$expr = { $gt: ['$quantity', '$reorderLevel'] };
    }

    const allowedSortFields = ['name', 'sku', 'price', 'quantity', 'createdAt'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const order = sortOrder === 'asc' ? 1 : -1;

    const total = await Product.countDocuments(filter);
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = hasPagination
      ? Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10))
      : Math.max(1, total || 1);
    const skip = hasPagination ? (page - 1) * limit : 0;

    const products = await Product.find(filter)
      .sort({ [sortField]: order })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: products.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      data: products,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get single product by ID
 * @route   GET /api/products/:id
 */
async function getProductById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID',
      });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Create a new product
 * @route   POST /api/products
 */
async function createProduct(req, res, next) {
  try {
    const [supplierFields, warehouseFields] = await Promise.all([
      resolveSupplierFields(req.body),
      resolveWarehouseFields(req.body),
    ]);
    const product = await Product.create({
      ...pickProductFields(req.body, CREATE_PRODUCT_FIELDS),
      ...supplierFields,
      ...warehouseFields,
    });
    await recordAudit({
      action: 'CREATE_PRODUCT',
      entityType: 'Product',
      entityId: product._id,
      details: `Created product ${product.name} (${product.sku})`,
      req,
    });
    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A product with this SKU already exists',
      });
    }
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors)
        .map((err) => err.message)
        .join(', ');
      return res.status(400).json({
        success: false,
        message,
      });
    }
    return next(error);
  }
}

/**
 * @desc    Update an existing product
 * @route   PUT /api/products/:id
 */
async function updateProduct(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID',
      });
    }

    const protectedFields = ['quantity', 'reservedQuantity', 'warehouseId'];
    const attemptedProtectedField = protectedFields.find((field) =>
      Object.prototype.hasOwnProperty.call(req.body, field)
    );
    if (attemptedProtectedField) {
      return res.status(400).json({
        success: false,
        message: `${attemptedProtectedField} must be changed through the inventory workflow`,
      });
    }

    const supplierFields = await resolveSupplierFields(req.body);
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { ...pickProductFields(req.body, UPDATE_PRODUCT_FIELDS), ...supplierFields },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    await recordAudit({
      action: 'UPDATE_PRODUCT',
      entityType: 'Product',
      entityId: product._id,
      details: `Updated product ${product.name} (${product.sku})`,
      req,
    });

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A product with this SKU already exists',
      });
    }
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors)
        .map((err) => err.message)
        .join(', ');
      return res.status(400).json({
        success: false,
        message,
      });
    }
    return next(error);
  }
}

/**
 * @desc    Delete a product
 * @route   DELETE /api/products/:id
 */
async function deleteProduct(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID',
      });
    }

    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    await recordAudit({
      action: 'DELETE_PRODUCT',
      entityType: 'Product',
      entityId: product._id,
      details: `Deleted product ${product.name} (${product.sku})`,
      req,
    });

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
      data: product,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getProducts,
  getLowStockProducts,
  getExpiringProducts,
  getProductByBarcode,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkImportProducts,
};

/**
 * @desc    Bulk import products from array
 * @route   POST /api/products/bulk-import
 */
async function bulkImportProducts(req, res, next) {
  try {
    const items = Array.isArray(req.body.products) ? req.body.products : null;
    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'products array is required and cannot be empty',
      });
    }

    let importedCount = 0;
    const errors = [];

    for (let i = 0; i < items.length; i += 1) {
      const row = items[i];
      try {
        await Product.create({
          name: row.name ? String(row.name).trim() : '',
          sku: row.sku ? String(row.sku).trim() : '',
          category: row.category ? String(row.category).trim() : '',
          price: Number(row.price),
          quantity: row.quantity !== undefined ? Number(row.quantity) : 0,
          reorderLevel:
            row.reorderLevel !== undefined ? Number(row.reorderLevel) : 10,
          unit: row.unit ? String(row.unit).trim() : 'pcs',
          description: row.description ? String(row.description).trim() : '',
        });
        importedCount += 1;
      } catch (err) {
        errors.push({
          row: i + 1,
          sku: row.sku || '',
          message: err.code === 11000 ? 'Duplicate SKU' : err.message,
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Imported ${importedCount} products`,
      importedCount,
      errors,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Get product by barcode
 * @route   GET /api/products/barcode/:code
 */
async function getProductByBarcode(req, res, next) {
  try {
    const code = req.params.code ? String(req.params.code).trim() : '';
    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Barcode is required',
      });
    }

    const product = await Product.findOne({ barcode: code });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found for this barcode',
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Get products expiring within N days (default 30) or already expired
 * @route   GET /api/products/expiring
 */
async function getExpiringProducts(req, res, next) {
  try {
    const days = Number(req.query.days) > 0 ? Number(req.query.days) : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + days);

    const products = await Product.find({
      expiryDate: { $ne: null, $lte: cutoff },
    }).sort({ expiryDate: 1 });

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Get products at or below reorder level
 * @route   GET /api/products/low-stock
 */
async function getLowStockProducts(req, res, next) {
  try {
    const products = await Product.find({
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    }).sort({ quantity: 1 });

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    return next(error);
  }
}
