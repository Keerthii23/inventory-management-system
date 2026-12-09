const mongoose = require('mongoose');
const Product = require('../models/Product');
const Reservation = require('../models/Reservation');
const StockTransaction = require('../models/StockTransaction');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

async function getReservations(req, res, next) {
  try {
    const reservations = await Reservation.find()
      .populate('product', 'name sku quantity reservedQuantity unit')
      .sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: reservations.length,
      data: reservations,
    });
  } catch (error) {
    return next(error);
  }
}

async function createReservation(req, res, next) {
  try {
    const { productId, quantity, reservedFor, notes } = req.body;
    if (!productId || !isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid product ID is required',
      });
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be at least 1',
      });
    }
    if (!reservedFor || !String(reservedFor).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Reserved-for reference is required',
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
      { $inc: { reservedQuantity: qty } },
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
      const available = exists.quantity - (exists.reservedQuantity || 0);
      return res.status(400).json({
        success: false,
        message: `Insufficient unreserved stock (available: ${available})`,
      });
    }

    const reservation = await Reservation.create({
      product: product._id,
      quantity: qty,
      reservedFor: String(reservedFor).trim(),
      notes: notes ? String(notes).trim() : '',
    });

    const populated = await Reservation.findById(reservation._id).populate(
      'product',
      'name sku quantity reservedQuantity unit'
    );

    return res.status(201).json({
      success: true,
      message: 'Stock reserved successfully',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

async function releaseReservation(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ID' });
    }
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }
    if (reservation.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: 'Only active reservations can be released',
      });
    }

    const product = await Product.findById(reservation.product);
    if (product) {
      product.reservedQuantity = Math.max(
        0,
        (product.reservedQuantity || 0) - reservation.quantity
      );
      await product.save();
    }

    reservation.status = 'RELEASED';
    await reservation.save();

    const populated = await Reservation.findById(reservation._id).populate(
      'product',
      'name sku quantity reservedQuantity unit'
    );

    return res.status(200).json({
      success: true,
      message: 'Reservation released',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

async function fulfillReservation(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ID' });
    }
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }
    if (reservation.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: 'Only active reservations can be fulfilled',
      });
    }

    const product = await Product.findById(reservation.product);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const prevQty = product.quantity;
    product.quantity = Math.max(0, product.quantity - reservation.quantity);
    product.reservedQuantity = Math.max(
      0,
      (product.reservedQuantity || 0) - reservation.quantity
    );
    await product.save();

    await StockTransaction.create({
      product: product._id,
      type: 'OUT',
      quantity: reservation.quantity,
      previousQuantity: prevQty,
      newQuantity: product.quantity,
      reference: reservation.reservedFor,
      notes: `Fulfilled reservation for ${reservation.reservedFor}`,
    });

    reservation.status = 'FULFILLED';
    await reservation.save();

    const populated = await Reservation.findById(reservation._id).populate(
      'product',
      'name sku quantity reservedQuantity unit'
    );

    return res.status(200).json({
      success: true,
      message: 'Reservation fulfilled',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getReservations,
  createReservation,
  releaseReservation,
  fulfillReservation,
};
