const express = require('express');
const {
  getNotifications,
  syncAlerts,
  markAsRead,
  markAllRead,
} = require('../controllers/notificationController');

const router = express.Router();

router.get('/', getNotifications);
router.post('/sync', syncAlerts);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markAsRead);

module.exports = router;
