const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const StockTransfer = require('../models/StockTransfer');
const Warehouse = require('../models/Warehouse');
const { isValidObjectId } = require('../utils/validators');

/**
 * @desc    Get all stock transfers
 * @route   GET /api/stock-transfers
 */
async function getStockTransfers(req, res, next) {
  try {
    const transfers = await StockTransfer.find()
      .populate('product', 'name sku unit')
      .sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: transfers.length,
      data: transfers,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Create a stock transfer between locations
 * @route   POST /api/stock-transfers
 */
async function createStockTransfer(req, res, next) {
  try {
    const {
      productId,
      fromLocation,
      toLocation,
      fromWarehouseId,
      toWarehouseId,
      quantity,
      notes,
    } = req.body;

    if (!isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid product ID is required',
      });
    }

    let from = fromLocation ? String(fromLocation).trim() : '';
    let to = toLocation ? String(toLocation).trim() : '';

    if (fromWarehouseId) {
      if (!isValidObjectId(fromWarehouseId)) {
        return res.status(400).json({ success: false, message: 'Invalid source warehouse ID' });
      }
      const fromWh = await Warehouse.findById(fromWarehouseId);
      if (!fromWh) {
        return res.status(404).json({ success: false, message: 'Source warehouse not found' });
      }
      from = `${fromWh.name} (${fromWh.code})`;
    }

    if (toWarehouseId) {
      if (!isValidObjectId(toWarehouseId)) {
        return res.status(400).json({ success: false, message: 'Invalid destination warehouse ID' });
      }
      const toWh = await Warehouse.findById(toWarehouseId);
      if (!toWh) {
        return res.status(404).json({ success: false, message: 'Destination warehouse not found' });
      }
      to = `${toWh.name} (${toWh.code})`;
    }
    if (!from || !to) {
      return res.status(400).json({
        success: false,
        message: 'Source and destination locations are required',
      });
    }
    if (from.toLowerCase() === to.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'Source and destination locations must be different',
      });
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be at least 1',
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    if (product.quantity < qty) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock to transfer (available: ${product.quantity})`,
      });
    }

    const transfer = await StockTransfer.create({
      product: product._id,
      fromLocation: from,
      toLocation: to,
      fromWarehouse: fromWarehouseId || null,
      toWarehouse: toWarehouseId || null,
      quantity: qty,
      status: 'COMPLETED',
      notes: notes ? String(notes).trim() : '',
    });

    if (toWarehouseId) {
      product.warehouseId = toWarehouseId;
      await product.save();
    }

    await StockTransaction.create({
      product: product._id,
      type: 'ADJUSTMENT',
      quantity: 0,
      previousQuantity: product.quantity,
      newQuantity: product.quantity,
      reason: `Transfer: ${from} → ${to} (${qty} ${product.unit || 'pcs'})`,
      notes: notes ? String(notes).trim() : '',
    });

    const populated = await StockTransfer.findById(transfer._id).populate(
      'product',
      'name sku unit'
    );

    return res.status(201).json({
      success: true,
      message: 'Stock transfer recorded successfully',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getStockTransfers, createStockTransfer };
