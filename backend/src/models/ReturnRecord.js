const mongoose = require('mongoose');

const returnRecordSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
    },
    type: {
      type: String,
      enum: ['CUSTOMER_RETURN', 'SUPPLIER_RETURN'],
      required: [true, 'Return type is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    reason: {
      type: String,
      required: [true, 'Return reason is required'],
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

returnRecordSchema.index({ createdAt: -1 });
returnRecordSchema.index({ product: 1, createdAt: -1 });

module.exports = mongoose.model('ReturnRecord', returnRecordSchema);
