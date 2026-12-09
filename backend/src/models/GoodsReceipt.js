const mongoose = require('mongoose');

const goodsReceiptSchema = new mongoose.Schema(
  {
    purchaseOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PurchaseOrder',
      required: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
    },
    receivedBy: {
      type: String,
      trim: true,
      default: 'Warehouse Staff',
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        receivedQuantity: {
          type: Number,
          required: true,
          min: 1,
        },
      },
    ],
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

goodsReceiptSchema.index({ purchaseOrder: 1, createdAt: -1 });
goodsReceiptSchema.index({ createdAt: -1 });

module.exports = mongoose.model('GoodsReceipt', goodsReceiptSchema);
