const mongoose = require('mongoose');
const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const StockTransaction = require('../models/StockTransaction');
const Supplier = require('../models/Supplier');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * @desc    Get all purchase orders
 * @route   GET /api/purchase-orders
 */
async function getPurchaseOrders(req, res, next) {
  try {
    const filter = {};
    if (
      req.query.status &&
      ['PENDING', 'ORDERED', 'RECEIVED', 'CANCELLED'].includes(req.query.status)
    ) {
      filter.status = req.query.status;
    }

    const orders = await PurchaseOrder.find(filter)
      .populate('supplier', 'name email phone')
      .populate('items.product', 'name sku unit')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = orders.map((order) => ({
      ...order,
      totalCost: (order.items || []).reduce(
        (sum, item) => sum + (item.quantity || 0) * (item.unitCost || 0),
        0
      ),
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
 * @desc    Create a purchase order (does NOT increase stock)
 * @route   POST /api/purchase-orders
 */
async function createPurchaseOrder(req, res, next) {
  try {
    const { orderNumber, supplier, items, expectedDate, notes } = req.body;

    if (!orderNumber || !String(orderNumber).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Order number is required',
      });
    }

    if (!supplier || !isValidObjectId(supplier)) {
      return res.status(400).json({
        success: false,
        message: 'Valid supplier ID is required',
      });
    }

    const supplierDoc = await Supplier.findById(supplier);
    if (!supplierDoc) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found',
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one order item is required',
      });
    }

    for (const item of items) {
      if (!item.product || !isValidObjectId(item.product)) {
        return res.status(400).json({
          success: false,
          message: 'Each item must have a valid product ID',
        });
      }
      if (!Number.isFinite(Number(item.quantity)) || Number(item.quantity) < 1) {
        return res.status(400).json({
          success: false,
          message: 'Item quantity must be at least 1',
        });
      }
      if (!Number.isFinite(Number(item.unitCost)) || Number(item.unitCost) < 0) {
        return res.status(400).json({
          success: false,
          message: 'Item unit cost cannot be negative',
        });
      }
    }

    const order = await PurchaseOrder.create({
      orderNumber: String(orderNumber).trim(),
      supplier,
      items: items.map((item) => ({
        product: item.product,
        quantity: Number(item.quantity),
        unitCost: Number(item.unitCost),
      })),
      expectedDate: expectedDate || null,
      notes: notes ? String(notes).trim() : '',
    });

    const populated = await PurchaseOrder.findById(order._id)
      .populate('supplier', 'name email phone')
      .populate('items.product', 'name sku unit');

    return res.status(201).json({
      success: true,
      message: 'Purchase order created successfully',
      data: populated,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A purchase order with this order number already exists',
      });
    }
    return next(error);
  }
}

/**
 * @desc    Receive a purchase order and increment product stock
 * @route   POST /api/purchase-orders/:id/receive
 */
async function receivePurchaseOrder(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase order ID',
      });
    }

    const order = await PurchaseOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Purchase order not found',
      });
    }

    if (order.status === 'RECEIVED') {
      return res.status(400).json({
        success: false,
        message: 'Purchase order has already been received',
      });
    }

    if (order.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot receive a cancelled purchase order',
      });
    }

    for (const item of order.items) {
      const product = await Product.findById(item.product);
      if (!product) continue;

      const previousQuantity = product.quantity;
      product.quantity += item.quantity;
      await product.save();

      await StockTransaction.create({
        product: product._id,
        type: 'IN',
        quantity: item.quantity,
        previousQuantity,
        newQuantity: product.quantity,
        reference: order.orderNumber,
        notes: `Received via Purchase Order ${order.orderNumber}`,
      });
    }

    order.status = 'RECEIVED';
    order.receivedDate = new Date();
    await order.save();

    const populated = await PurchaseOrder.findById(order._id)
      .populate('supplier', 'name email phone')
      .populate('items.product', 'name sku unit');

    return res.status(200).json({
      success: true,
      message: 'Purchase order received and stock updated',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Cancel a purchase order
 * @route   POST /api/purchase-orders/:id/cancel
 */
async function cancelPurchaseOrder(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase order ID',
      });
    }

    const order = await PurchaseOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Purchase order not found',
      });
    }

    if (order.status === 'RECEIVED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel a received purchase order',
      });
    }

    order.status = 'CANCELLED';
    await order.save();

    const populated = await PurchaseOrder.findById(order._id)
      .populate('supplier', 'name email phone')
      .populate('items.product', 'name sku unit');

    return res.status(200).json({
      success: true,
      message: 'Purchase order cancelled',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getPurchaseOrders,
  createPurchaseOrder,
  markPurchaseOrderOrdered,
  receivePurchaseOrder,
  cancelPurchaseOrder,
};

/**
 * @desc    Mark a pending purchase order as ORDERED
 * @route   POST /api/purchase-orders/:id/order
 */
async function markPurchaseOrderOrdered(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase order ID',
      });
    }

    const order = await PurchaseOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Purchase order not found',
      });
    }

    if (order.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Only pending purchase orders can be marked as ordered',
      });
    }

    order.status = 'ORDERED';
    await order.save();

    const populated = await PurchaseOrder.findById(order._id)
      .populate('supplier', 'name email phone')
      .populate('items.product', 'name sku unit');

    return res.status(200).json({
      success: true,
      message: 'Purchase order marked as ordered',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}
