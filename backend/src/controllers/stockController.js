const mongoose = require('mongoose');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const { recordAudit } = require('../utils/auditHelper');
const { triggerLowStockAlertIfNeeded } = require('../utils/notificationHelper');
const { validateStockAdjustment, getAvailableQuantity } = require('../utils/stockValidation');

/**
 * @desc    Increase product stock (Stock In)
 * @route   POST /api/stock/in
 */
async function stockIn(req, res, next) {
  try {
    const { productId, quantity, reference, notes } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid product ID is required',
      });
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be greater than 0',
      });
    }

    const product = await Product.findByIdAndUpdate(
      productId,
      { $inc: { quantity: qty } },
      { new: true }
    );
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const previousQuantity = product.quantity - qty;

    const transaction = await StockTransaction.create({
      product: product._id,
      type: 'IN',
      quantity: qty,
      previousQuantity,
      newQuantity: product.quantity,
      reference: reference ? String(reference).trim() : '',
      notes: notes ? String(notes).trim() : '',
    });

    await recordAudit({
      action: 'STOCK_IN',
      entityType: 'Product',
      entityId: product._id,
      details: `Stock in +${qty} for ${product.name} (${previousQuantity} -> ${product.quantity})`,
      req,
    });

    return res.status(200).json({
      success: true,
      message: 'Stock added successfully',
      data: {
        product,
        transaction,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { stockIn, stockOut, adjustStock, getTransactions };

/**
 * @desc    Get inventory transaction history
 * @route   GET /api/stock/transactions
 */
async function getTransactions(req, res, next) {
  try {
    const filter = {};
    if (req.query.type && ['IN', 'OUT', 'ADJUSTMENT'].includes(req.query.type)) {
      filter.type = req.query.type;
    }

    const total = await StockTransaction.countDocuments(filter);
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = hasPagination
      ? Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15))
      : Math.max(1, total || 1);
    const skip = hasPagination ? (page - 1) * limit : 0;

    const transactions = await StockTransaction.find(filter)
      .populate('product', 'name sku unit')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      count: transactions.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      data: transactions,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Adjust product stock to a specific quantity
 * @route   POST /api/stock/adjust
 */
async function adjustStock(req, res, next) {
  try {
    const { productId, newQuantity, reason, notes } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid product ID is required',
      });
    }

    const targetQty = Number(newQuantity);
    if (
      newQuantity === undefined ||
      newQuantity === '' ||
      !Number.isFinite(targetQty) ||
      targetQty < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'New quantity must be 0 or greater',
      });
    }

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Adjustment reason is required',
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const validationMessage = validateStockAdjustment(
      targetQty,
      product.reservedQuantity || 0
    );
    if (validationMessage) {
      return res.status(400).json({
        success: false,
        message: validationMessage,
      });
    }

    const previousQuantity = product.quantity;
    const delta = targetQty - previousQuantity;
    const updatedProduct = await Product.findOneAndUpdate(
      {
        _id: productId,
        quantity: previousQuantity,
        reservedQuantity: { $lte: targetQty },
      },
      { $set: { quantity: targetQty } },
      { new: true }
    );
    if (!updatedProduct) {
      return res.status(409).json({
        success: false,
        message: 'Stock changed during this adjustment. Refresh the product and try again.',
      });
    }
    Object.assign(product, updatedProduct.toObject());

    const transaction = await StockTransaction.create({
      product: product._id,
      type: 'ADJUSTMENT',
      quantity: delta,
      previousQuantity,
      newQuantity: product.quantity,
      reason: String(reason).trim(),
      notes: notes ? String(notes).trim() : '',
    });

    await recordAudit({
      action: 'STOCK_ADJUSTMENT',
      entityType: 'Product',
      entityId: product._id,
      details: `Adjusted ${product.name} (${previousQuantity} -> ${product.quantity}): ${reason}`,
      req,
    });
    await triggerLowStockAlertIfNeeded(product);

    return res.status(200).json({
      success: true,
      message: 'Stock adjusted successfully',
      data: {
        product,
        transaction,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Decrease product stock (Stock Out)
 * @route   POST /api/stock/out
 */
async function stockOut(req, res, next) {
  try {
    const { productId, quantity, reference, notes } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid product ID is required',
      });
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be greater than 0',
      });
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: productId,
        $expr: {
          $gte: [
            { $subtract: ['$quantity', { $ifNull: ['$reservedQuantity', 0] }] },
            qty,
          ],
        },
      },
      { $inc: { quantity: -qty } },
      { new: true }
    );
    if (!product) {
      const exists = await Product.findById(productId);
      if (!exists) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }
      return res.status(400).json({
        success: false,
        message: `Insufficient unreserved stock available (available: ${getAvailableQuantity(exists.quantity, exists.reservedQuantity)})`,
      });
    }

    const previousQuantity = product.quantity + qty;

    const transaction = await StockTransaction.create({
      product: product._id,
      type: 'OUT',
      quantity: qty,
      previousQuantity,
      newQuantity: product.quantity,
      reference: reference ? String(reference).trim() : '',
      notes: notes ? String(notes).trim() : '',
    });

    await recordAudit({
      action: 'STOCK_OUT',
      entityType: 'Product',
      entityId: product._id,
      details: `Stock out -${qty} for ${product.name} (${previousQuantity} -> ${product.quantity})`,
      req,
    });
    await triggerLowStockAlertIfNeeded(product);

    return res.status(200).json({
      success: true,
      message: 'Stock removed successfully',
      data: {
        product,
        transaction,
      },
    });
  } catch (error) {
    return next(error);
  }
}
