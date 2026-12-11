const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const Supplier = require('../models/Supplier');
const { recordAudit } = require('../utils/auditHelper');
const { isValidEmail, isValidObjectId } = require('../utils/validators');

/**
 * @desc    Get all suppliers
 * @route   GET /api/suppliers
 */
async function getSuppliers(req, res, next) {
  try {
    const [suppliers, counts] = await Promise.all([
      Supplier.find().sort({ name: 1 }).lean(),
      Product.aggregate([
        { $match: { supplierId: { $ne: null } } },
        { $group: { _id: '$supplierId', count: { $sum: 1 } } },
      ]),
    ]);
    const countMap = {};
    for (const c of counts) {
      countMap[String(c._id)] = c.count;
    }
    const enriched = suppliers.map((s) => ({
      ...s,
      productCount: countMap[String(s._id)] || 0,
    }));
    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Get supplier by ID
 * @route   GET /api/suppliers/:id
 */
async function getSupplierById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID',
      });
    }

    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found',
      });
    }

    const [products, purchaseOrders] = await Promise.all([
      Product.find({
        $or: [{ supplierId: supplier._id }, { supplier: supplier.name }],
      }).sort({ name: 1 }),
      PurchaseOrder.find({ supplier: supplier._id })
        .populate('items.product', 'name sku')
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...supplier.toObject(),
        products,
        purchaseOrders,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Create a new supplier
 * @route   POST /api/suppliers
 */
async function createSupplier(req, res, next) {
  try {
    const name = req.body.name ? String(req.body.name).trim() : '';
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Supplier name is required',
      });
    }

    const email = req.body.email ? String(req.body.email).trim() : '';
    if (email && !isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    const supplier = await Supplier.create({
      name,
      contactPerson: req.body.contactPerson
        ? String(req.body.contactPerson).trim()
        : '',
      email,
      phone: req.body.phone ? String(req.body.phone).trim() : '',
      address: req.body.address ? String(req.body.address).trim() : '',
      notes: req.body.notes ? String(req.body.notes).trim() : '',
    });
    await recordAudit({ action: 'CREATE_SUPPLIER', entityType: 'Supplier', entityId: supplier._id, details: `Created supplier ${supplier.name}`, req });

    return res.status(201).json({
      success: true,
      message: 'Supplier created successfully',
      data: supplier,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A supplier with this name already exists',
      });
    }
    return next(error);
  }
}

/**
 * @desc    Update a supplier
 * @route   PUT /api/suppliers/:id
 */
async function updateSupplier(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID',
      });
    }

    const name = req.body.name ? String(req.body.name).trim() : '';
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Supplier name is required',
      });
    }

    const email = req.body.email ? String(req.body.email).trim() : '';
    if (email && !isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      {
        name,
        contactPerson: req.body.contactPerson
          ? String(req.body.contactPerson).trim()
          : '',
        email,
        phone: req.body.phone ? String(req.body.phone).trim() : '',
        address: req.body.address ? String(req.body.address).trim() : '',
        notes: req.body.notes ? String(req.body.notes).trim() : '',
      },
      { new: true, runValidators: true }
    );

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found',
      });
    }
    await recordAudit({ action: 'UPDATE_SUPPLIER', entityType: 'Supplier', entityId: supplier._id, details: `Updated supplier ${supplier.name}`, req });

    return res.status(200).json({
      success: true,
      message: 'Supplier updated successfully',
      data: supplier,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A supplier with this name already exists',
      });
    }
    return next(error);
  }
}

/**
 * @desc    Delete a supplier
 * @route   DELETE /api/suppliers/:id
 */
async function deleteSupplier(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID',
      });
    }

    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found',
      });
    }

    const [hasProducts, hasOrders] = await Promise.all([
      Product.exists({
        $or: [{ supplierId: supplier._id }, { supplier: supplier.name }],
      }),
      PurchaseOrder.exists({ supplier: supplier._id }),
    ]);

    if (hasProducts || hasOrders) {
      return res.status(409).json({
        success: false,
        message:
          'Cannot delete supplier associated with existing products or purchase orders',
      });
    }

    await supplier.deleteOne();
    await recordAudit({ action: 'DELETE_SUPPLIER', entityType: 'Supplier', entityId: supplier._id, details: `Deleted supplier ${supplier.name}`, req });

    return res.status(200).json({
      success: true,
      message: 'Supplier deleted successfully',
      data: supplier,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};
