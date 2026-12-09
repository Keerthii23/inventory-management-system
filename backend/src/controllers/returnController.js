const mongoose = require('mongoose');
const Product = require('../models/Product');
const ReturnRecord = require('../models/ReturnRecord');
const StockTransaction = require('../models/StockTransaction');
const { triggerLowStockAlertIfNeeded } = require('../utils/notificationHelper');
const { getAvailableQuantity } = require('../utils/stockValidation');
const { recordAudit } = require('../utils/auditHelper');

async function getReturns(req, res, next) {
  try {
    const returns = await ReturnRecord.find()
      .populate('product', 'name sku unit')
      .sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: returns.length,
      data: returns,
    });
  } catch (error) {
    return next(error);
  }
}

async function createReturn(req, res, next) {
  try {
    const { productId, type, quantity, reason, notes } = req.body;
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid product ID is required',
      });
    }
    if (!['CUSTOMER_RETURN', 'SUPPLIER_RETURN'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Return type must be CUSTOMER_RETURN or SUPPLIER_RETURN',
      });
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be at least 1',
      });
    }
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Return reason is required',
      });
    }

    let product;
    let prevQty;

    if (type === 'SUPPLIER_RETURN') {
      const currentProduct = await Product.findById(productId);
      if (!currentProduct) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }
      const available = getAvailableQuantity(
        currentProduct.quantity,
        currentProduct.reservedQuantity
      );
      if (available < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient unreserved stock to return to supplier (available: ${available})`,
        });
      }

      product = await Product.findOneAndUpdate(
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
        return res.status(409).json({
          success: false,
          message: 'Available stock changed during supplier return. Refresh and try again.',
        });
      }
      prevQty = product.quantity + qty;
    } else {
      product = await Product.findByIdAndUpdate(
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
      prevQty = product.quantity - qty;
    }

    await triggerLowStockAlertIfNeeded(product);

    const record = await ReturnRecord.create({
      product: product._id,
      type,
      quantity: qty,
      reason: String(reason).trim(),
      notes: notes ? String(notes).trim() : '',
    });

    await StockTransaction.create({
      product: product._id,
      type: type === 'CUSTOMER_RETURN' ? 'IN' : 'OUT',
      quantity: qty,
      previousQuantity: prevQty,
      newQuantity: product.quantity,
      reason: `${type}: ${String(reason).trim()}`,
      notes: notes ? String(notes).trim() : '',
    });

    await recordAudit({ action: 'CREATE_RETURN', entityType: 'ReturnRecord', entityId: record._id, details: `Recorded ${type.toLowerCase()} of ${qty} units for ${product.name}`, req });

    const populated = await ReturnRecord.findById(record._id).populate(
      'product',
      'name sku unit'
    );

    return res.status(201).json({
      success: true,
      message: 'Return recorded successfully',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getReturns, createReturn };
