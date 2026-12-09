const express = require('express');
const {
  getNotifications,
  syncAlerts,
  markAsRead,
  markAllRead,
} = require('../controllers/notificationController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/', getNotifications);
router.post('/sync', syncAlerts);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markAsRead);

module.exports = router;
