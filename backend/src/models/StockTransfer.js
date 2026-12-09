const mongoose = require('mongoose');

const stockTransferSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
    },
    fromLocation: {
      type: String,
      required: [true, 'Source location is required'],
      trim: true,
    },
    toLocation: {
      type: String,
      required: [true, 'Destination location is required'],
      trim: true,
    },
    fromWarehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      default: null,
    },
    toWarehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      default: null,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'CANCELLED'],
      default: 'COMPLETED',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

stockTransferSchema.index({ createdAt: -1 });
stockTransferSchema.index({ product: 1, createdAt: -1 });
stockTransferSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('StockTransfer', stockTransferSchema);
