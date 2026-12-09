const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      trim: true,
      default: 'Inventory Management System',
    },
    currency: {
      type: String,
      trim: true,
      default: 'USD',
    },
    defaultReorderLevel: {
      type: Number,
      min: 0,
      default: 10,
    },
    expiryAlertDays: {
      type: Number,
      min: 1,
      default: 30,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
