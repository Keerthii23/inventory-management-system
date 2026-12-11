const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    reservedFor: {
      type: String,
      required: [true, 'Reserved-for reference is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'RELEASED', 'FULFILLED'],
      default: 'ACTIVE',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

reservationSchema.index({ status: 1, createdAt: -1 });
reservationSchema.index({ product: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Reservation', reservationSchema);
