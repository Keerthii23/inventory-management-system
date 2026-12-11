const express = require('express');
const {
  getMe,
  getUsers,
  login,
  register,
  updateUserRole,
} = require('../controllers/authController');
const { authorize, protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/users', protect, authorize('admin'), getUsers);
router.patch('/users/:id/role', protect, authorize('admin'), updateUserRole);

module.exports = router;
