const { sendDuplicateKeyConflict } = require('../utils/errorResponses');
const CustomerOrder = require('../models/CustomerOrder');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const { recordAudit } = require('../utils/auditHelper');
const { triggerLowStockAlertIfNeeded } = require('../utils/notificationHelper');
const { isValidObjectId } = require('../utils/validators');
const { getAvailableQuantity } = require('../utils/stockValidation');
const {
  aggregateCustomerOrderItems,
  getCustomerOrderTransitionError,
} = require('../utils/customerOrderUtils');

async function getCustomerOrders(req, res, next) {
  try {
    const orders = await CustomerOrder.find()
      .populate('items.product', 'name sku unit price quantity')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = orders.map((o) => ({
      ...o,
      totalAmount: (o.items || []).reduce(
        (sum, i) => sum + (i.quantity || 0) * (i.unitPrice || 0),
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

async function createCustomerOrder(req, res, next) {
  try {
    const { orderNumber, customerName, items, notes } = req.body;
    if (!orderNumber || !String(orderNumber).trim()) {
      return res.status(400).json({ success: false, message: 'Order number is required' });
    }
    if (!customerName || !String(customerName).trim()) {
      return res.status(400).json({ success: false, message: 'Customer name is required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one item is required' });
    }

    const normalizedItems = [];
    const seenProducts = new Set();
    for (const item of items) {
      if (!isValidObjectId(item.product)) {
        return res.status(400).json({ success: false, message: 'Valid product ID is required' });
      }
      const qty = Number(item.quantity);
      if (!Number.isFinite(qty) || qty < 1) {
        return res.status(400).json({ success: false, message: 'Quantity must be at least 1' });
      }
      const productId = String(item.product);
      if (seenProducts.has(productId)) {
        return res.status(400).json({
          success: false,
          message: 'A product can appear only once in a customer order',
        });
      }
      seenProducts.add(productId);

      const prod = await Product.findById(item.product);
      if (!prod) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      const available = getAvailableQuantity(prod.quantity, prod.reservedQuantity);
      if (available < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient unreserved stock for ${prod.name} (available: ${available})`,
        });
      }
      const unitPrice = item.unitPrice !== undefined ? Number(item.unitPrice) : prod.price;
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Unit price must be a valid non-negative number',
        });
      }
      normalizedItems.push({
        product: prod._id,
        quantity: qty,
        unitPrice,
      });
    }

    const order = await CustomerOrder.create({
      orderNumber: String(orderNumber).trim(),
      customerName: String(customerName).trim(),
      items: normalizedItems,
      notes: notes ? String(notes).trim() : '',
    });

    const populated = await CustomerOrder.findById(order._id).populate(
      'items.product',
      'name sku unit price quantity'
    );

    return res.status(201).json({
      success: true,
      message: 'Customer order created successfully',
      data: populated,
    });
  } catch (error) {
    if (sendDuplicateKeyConflict(res, error, 'A customer order with this order number already exists')) return;
    return next(error);
  }
}

async function fulfillCustomerOrder(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }

    const order = await CustomerOrder.findOneAndUpdate(
      { _id: req.params.id, status: 'PENDING' },
      { $set: { status: 'FULFILLING' } },
      { new: true }
    );
    if (!order) {
      const current = await CustomerOrder.findById(req.params.id);
      const conflict = getCustomerOrderTransitionError(current);
      return res.status(conflict.statusCode).json({
        success: false,
        message: conflict.message,
      });
    }

    const appliedChanges = [];
    const groupedItems = aggregateCustomerOrderItems(order.items);

    try {
      for (const item of groupedItems) {
        const updated = await Product.findOneAndUpdate(
          {
            _id: item.product,
            $expr: {
              $gte: [
                { $subtract: ['$quantity', { $ifNull: ['$reservedQuantity', 0] }] },
                item.quantity,
              ],
            },
          },
          { $inc: { quantity: -item.quantity } },
          { new: true }
        );
        if (!updated) {
          const error = new Error('Insufficient unreserved stock to fulfill customer order');
          error.statusCode = 409;
          throw error;
        }

        const applied = {
          productId: updated._id,
          quantity: item.quantity,
          transactionId: null,
          updatedProduct: updated,
        };
        appliedChanges.push(applied);

        const transaction = await StockTransaction.create({
          product: updated._id,
          type: 'OUT',
          quantity: item.quantity,
          previousQuantity: updated.quantity + item.quantity,
          newQuantity: updated.quantity,
          reference: order.orderNumber,
          notes: `Fulfilled customer order ${order.orderNumber} for ${order.customerName}`,
        });
        applied.transactionId = transaction._id;
      }

      order.status = 'FULFILLED';
      await order.save();
    } catch (error) {
      for (const applied of appliedChanges.reverse()) {
        await Product.findByIdAndUpdate(applied.productId, {
          $inc: { quantity: applied.quantity },
        });
        if (applied.transactionId) {
          await StockTransaction.findByIdAndDelete(applied.transactionId);
        }
      }
      await CustomerOrder.findOneAndUpdate(
        { _id: order._id, status: 'FULFILLING' },
        { $set: { status: 'PENDING' } }
      );
      if (error.statusCode) {
        return res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
      }
      return next(error);
    }

    for (const applied of appliedChanges) {
      await triggerLowStockAlertIfNeeded(applied.updatedProduct);
    }

    await recordAudit({
      action: 'FULFILL_CUSTOMER_ORDER',
      entityType: 'CustomerOrder',
      entityId: order._id,
      details: `Fulfilled order ${order.orderNumber} for ${order.customerName}`,
      req,
    });

    const populated = await CustomerOrder.findById(order._id).populate(
      'items.product',
      'name sku unit price quantity'
    );

    return res.status(200).json({
      success: true,
      message: 'Customer order fulfilled and stock deducted',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCustomerOrders,
  createCustomerOrder,
  fulfillCustomerOrder,
};
