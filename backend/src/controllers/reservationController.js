const mongoose = require('mongoose');
const Product = require('../models/Product');
const Reservation = require('../models/Reservation');
const StockTransaction = require('../models/StockTransaction');
const { recordAudit } = require('../utils/auditHelper');
const { getReservationTransitionError } = require('../utils/reservationTransitions');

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
    await recordAudit({ action: 'CREATE_RESERVATION', entityType: 'Reservation', entityId: reservation._id, details: `Reserved ${qty} units for ${String(reservedFor).trim()}`, req });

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

    const reservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, status: 'ACTIVE' },
      { $set: { status: 'RELEASED' } },
      { new: true }
    );
    if (!reservation) {
      const current = await Reservation.findById(req.params.id);
      const conflict = getReservationTransitionError(current, 'released');
      return res.status(conflict.statusCode).json({
        success: false,
        message: conflict.message,
      });
    }

    const productExists = await Product.exists({ _id: reservation.product });
    if (productExists) {
      const product = await Product.findOneAndUpdate(
        {
          _id: reservation.product,
          reservedQuantity: { $gte: reservation.quantity },
        },
        { $inc: { reservedQuantity: -reservation.quantity } },
        { new: true }
      );
      if (!product) {
        await Reservation.findOneAndUpdate(
          { _id: reservation._id, status: 'RELEASED' },
          { $set: { status: 'ACTIVE' } }
        );
        return res.status(409).json({
          success: false,
          message: 'Reserved stock changed before release. Refresh and try again.',
        });
      }
    }

    await recordAudit({ action: 'RELEASE_RESERVATION', entityType: 'Reservation', entityId: reservation._id, details: `Released reservation ${reservation._id}`, req });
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

    const reservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, status: 'ACTIVE' },
      { $set: { status: 'FULFILLED' } },
      { new: true }
    );
    if (!reservation) {
      const current = await Reservation.findById(req.params.id);
      const conflict = getReservationTransitionError(current, 'fulfilled');
      return res.status(conflict.statusCode).json({
        success: false,
        message: conflict.message,
      });
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: reservation.product,
        quantity: { $gte: reservation.quantity },
        reservedQuantity: { $gte: reservation.quantity },
      },
      {
        $inc: {
          quantity: -reservation.quantity,
          reservedQuantity: -reservation.quantity,
        },
      },
      { new: true }
    );

    if (!product) {
      const exists = await Product.exists({ _id: reservation.product });
      await Reservation.findOneAndUpdate(
        { _id: reservation._id, status: 'FULFILLED' },
        { $set: { status: 'ACTIVE' } }
      );
      return res.status(exists ? 409 : 404).json({
        success: false,
        message: exists
          ? 'Available or reserved stock changed before fulfillment. Refresh and try again.'
          : 'Product not found',
      });
    }

    try {
      await StockTransaction.create({
        product: product._id,
        type: 'OUT',
        quantity: reservation.quantity,
        previousQuantity: product.quantity + reservation.quantity,
        newQuantity: product.quantity,
        reference: reservation.reservedFor,
        notes: `Fulfilled reservation for ${reservation.reservedFor}`,
      });
    } catch (error) {
      await Product.findByIdAndUpdate(product._id, {
        $inc: {
          quantity: reservation.quantity,
          reservedQuantity: reservation.quantity,
        },
      });
      await Reservation.findOneAndUpdate(
        { _id: reservation._id, status: 'FULFILLED' },
        { $set: { status: 'ACTIVE' } }
      );
      throw error;
    }

    await recordAudit({ action: 'FULFILL_RESERVATION', entityType: 'Reservation', entityId: reservation._id, details: `Fulfilled reservation ${reservation._id}`, req });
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
