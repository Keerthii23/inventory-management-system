const mongoose = require('mongoose');
const GoodsReceipt = require('../models/GoodsReceipt');
const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const StockTransaction = require('../models/StockTransaction');
const Supplier = require('../models/Supplier');
const { recordAudit } = require('../utils/auditHelper');
const { buildGoodsReceiptPlan } = require('../utils/goodsReceiptUtils');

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
      ['PENDING', 'ORDERED', 'PARTIAL', 'RECEIVED', 'CANCELLED'].includes(req.query.status)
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
    await recordAudit({ action: 'CREATE_PURCHASE_ORDER', entityType: 'PurchaseOrder', entityId: order._id, details: `Created purchase order ${order.orderNumber}`, req });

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

    const planResult = buildGoodsReceiptPlan(order.items, undefined);
    if (planResult.error) {
      return res.status(400).json({
        success: false,
        message: planResult.error,
      });
    }

    const productIds = [...new Set(planResult.plan.map((line) => line.productId))];
    const existingProducts = await Product.find({ _id: { $in: productIds } }).select('_id');
    const existingProductIds = new Set(existingProducts.map((product) => String(product._id)));
    const missingProduct = productIds.find((productId) => !existingProductIds.has(productId));
    if (missingProduct) {
      return res.status(409).json({
        success: false,
        message: `Product ${missingProduct} no longer exists; no goods were received`,
      });
    }

    const receivedItems = [];
    const appliedChanges = [];
    let receipt;

    try {
      for (const line of planResult.plan) {
        const product = await Product.findByIdAndUpdate(
          line.productId,
          { $inc: { quantity: line.quantity } },
          { new: true }
        );
        if (!product) {
          const error = new Error('A purchase-order product was removed during receipt');
          error.statusCode = 409;
          throw error;
        }

        const applied = {
          productId: product._id,
          quantity: line.quantity,
          transactionId: null,
        };
        appliedChanges.push(applied);

        const previousQuantity = product.quantity - line.quantity;
        const transaction = await StockTransaction.create({
          product: product._id,
          type: 'IN',
          quantity: line.quantity,
          previousQuantity,
          newQuantity: product.quantity,
          reference: order.orderNumber,
          notes: `Received via Purchase Order ${order.orderNumber}`,
        });
        applied.transactionId = transaction._id;

        line.item.receivedQuantity = (line.item.receivedQuantity || 0) + line.quantity;
        receivedItems.push({
          product: product._id,
          receivedQuantity: line.quantity,
        });
      }

      receipt = await GoodsReceipt.create({
        purchaseOrder: order._id,
        orderNumber: order.orderNumber,
        receivedBy: req.body.receivedBy ? String(req.body.receivedBy).trim() : 'Warehouse Staff',
        items: receivedItems,
        notes: req.body.notes ? String(req.body.notes).trim() : '',
      });

      order.status = 'RECEIVED';
      order.receivedDate = new Date();
      await order.save();
      await recordAudit({ action: 'RECEIVE_PURCHASE_ORDER', entityType: 'PurchaseOrder', entityId: order._id, details: `Received remaining quantities for purchase order ${order.orderNumber}`, req });
    } catch (error) {
      for (const applied of appliedChanges.reverse()) {
        await Product.findByIdAndUpdate(applied.productId, {
          $inc: { quantity: -applied.quantity },
        });
        if (applied.transactionId) {
          await StockTransaction.findByIdAndDelete(applied.transactionId);
        }
      }
      if (receipt) {
        await GoodsReceipt.findByIdAndDelete(receipt._id);
      }
      throw error;
    }

    const populated = await PurchaseOrder.findById(order._id)
      .populate('supplier', 'name email phone')
      .populate('items.product', 'name sku unit');

    return res.status(200).json({
      success: true,
      message: 'Remaining purchase-order quantities received and stock updated',
      data: populated,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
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
    await recordAudit({ action: 'CANCEL_PURCHASE_ORDER', entityType: 'PurchaseOrder', entityId: order._id, details: `Cancelled purchase order ${order.orderNumber}`, req });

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
  createGoodsReceipt,
  getGoodsReceipts,
  getReorderSuggestions,
};

/**
 * @desc    Get low-stock reorder suggestions
 * @route   GET /api/purchase-orders/reorder-suggestions
 */
async function getReorderSuggestions(req, res, next) {
  try {
    const lowStock = await Product.find({
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    })
      .sort({ quantity: 1 })
      .lean();

    const suggestions = lowStock.map((p) => ({
      _id: p._id,
      name: p.name,
      sku: p.sku,
      quantity: p.quantity,
      reorderLevel: p.reorderLevel ?? 10,
      supplierId: p.supplierId || '',
      supplier: p.supplier || '',
      unitCost: p.price || 0,
      suggestedQuantity: Math.max(10, (p.reorderLevel ?? 10) * 2 - p.quantity),
    }));

    return res.status(200).json({
      success: true,
      count: suggestions.length,
      data: suggestions,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Create a goods receipt for a purchase order and update stock
 * @route   POST /api/purchase-orders/:id/goods-receipt
 */
async function createGoodsReceipt(req, res, next) {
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

    if (order.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot receive goods for a cancelled order',
      });
    }

    if (order.status === 'RECEIVED') {
      return res.status(400).json({
        success: false,
        message: 'Purchase order has already been fully received',
      });
    }

    const { receivedBy, notes, items: requestedItems } = req.body;
    const planResult = buildGoodsReceiptPlan(order.items, requestedItems);
    if (planResult.error) {
      return res.status(400).json({
        success: false,
        message: planResult.error,
      });
    }

    const productIds = [...new Set(planResult.plan.map((line) => line.productId))];
    const existingProducts = await Product.find({ _id: { $in: productIds } }).select('_id');
    const existingProductIds = new Set(existingProducts.map((product) => String(product._id)));
    const missingProduct = productIds.find((productId) => !existingProductIds.has(productId));
    if (missingProduct) {
      return res.status(409).json({
        success: false,
        message: `Product ${missingProduct} no longer exists; no goods were received`,
      });
    }

    const receivedItems = [];

    for (const line of planResult.plan) {
      const product = await Product.findByIdAndUpdate(
        line.productId,
        { $inc: { quantity: line.quantity } },
        { new: true }
      );
      if (!product) {
        const error = new Error('A purchase-order product was removed during goods receipt');
        error.statusCode = 409;
        throw error;
      }

      const previousQuantity = product.quantity - line.quantity;
      line.item.receivedQuantity = (line.item.receivedQuantity || 0) + line.quantity;

      await StockTransaction.create({
        product: product._id,
        type: 'IN',
        quantity: line.quantity,
        previousQuantity,
        newQuantity: product.quantity,
        reference: order.orderNumber,
        notes: notes
          ? String(notes).trim()
          : `Goods receipt for PO ${order.orderNumber}`,
      });

      receivedItems.push({
        product: product._id,
        receivedQuantity: line.quantity,
      });
    }

    const receipt = await GoodsReceipt.create({
      purchaseOrder: order._id,
      orderNumber: order.orderNumber,
      receivedBy: receivedBy ? String(receivedBy).trim() : 'Warehouse Staff',
      items: receivedItems,
      notes: notes ? String(notes).trim() : '',
    });

    const allReceived = order.items.every(
      (i) => (i.receivedQuantity || 0) >= i.quantity
    );
    order.status = allReceived ? 'RECEIVED' : 'PARTIAL';
    if (allReceived) order.receivedDate = new Date();
    await order.save();
    await recordAudit({ action: 'CREATE_GOODS_RECEIPT', entityType: 'GoodsReceipt', entityId: receipt._id, details: `Recorded goods receipt for purchase order ${order.orderNumber}`, req });

    return res.status(201).json({
      success: true,
      message: 'Goods receipt recorded and stock updated',
      data: receipt,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return next(error);
  }
}

/**
 * @desc    Get all goods receipts
 * @route   GET /api/purchase-orders/goods-receipts
 */
async function getGoodsReceipts(req, res, next) {
  try {
    const receipts = await GoodsReceipt.find()
      .populate('items.product', 'name sku unit')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: receipts.length,
      data: receipts,
    });
  } catch (error) {
    return next(error);
  }
}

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
