const { isValidObjectId } = require('../utils/validators');
const Notification = require('../models/Notification');
const Product = require('../models/Product');

async function getNotifications(req, res, next) {
  try {
    const notifications = await Notification.find()
      .populate('product', 'name sku quantity')
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({ isRead: false });

    return res.status(200).json({
      success: true,
      unreadCount,
      data: notifications,
    });
  } catch (error) {
    return next(error);
  }
}

async function syncAlerts(req, res, next) {
  try {
    const lowStockProducts = await Product.find({
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    });

    let createdCount = 0;
    for (const prod of lowStockProducts) {
      const existingUnread = await Notification.exists({
        product: prod._id,
        type: 'LOW_STOCK',
        isRead: false,
      });
      if (!existingUnread) {
        await Notification.create({
          title: `Low Stock Alert: ${prod.name}`,
          message: `${prod.name} (${prod.sku}) has ${prod.quantity} ${prod.unit || 'pcs'} remaining (reorder level: ${prod.reorderLevel ?? 10}).`,
          type: 'LOW_STOCK',
          product: prod._id,
        });
        createdCount += 1;
      }
    }

    return res.status(200).json({
      success: true,
      message: `Synced alerts (${createdCount} new)`,
      createdCount,
    });
  } catch (error) {
    return next(error);
  }
}

async function markAsRead(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ID' });
    }
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    return res.status(200).json({ success: true, data: notification });
  } catch (error) {
    return next(error);
  }
}

async function markAllRead(req, res, next) {
  try {
    await Notification.updateMany({ isRead: false }, { isRead: true });
    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getNotifications,
  syncAlerts,
  markAsRead,
  markAllRead,
};
