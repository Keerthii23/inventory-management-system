const Notification = require('../models/Notification');

async function triggerLowStockAlertIfNeeded(product) {
  try {
    if (!product || product.quantity > (product.reorderLevel ?? 10)) {
      return;
    }

    const existingUnread = await Notification.exists({
      product: product._id,
      type: 'LOW_STOCK',
      isRead: false,
    });

    if (!existingUnread) {
      await Notification.create({
        title: `Low Stock Alert: ${product.name}`,
        message: `${product.name} (${product.sku}) has ${product.quantity} ${product.unit || 'pcs'} remaining (reorder level: ${product.reorderLevel ?? 10}).`,
        type: 'LOW_STOCK',
        product: product._id,
      });
    }
  } catch (err) {
    console.error('Notification trigger error:', err.message);
  }
}

module.exports = { triggerLowStockAlertIfNeeded };
