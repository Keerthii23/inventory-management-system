const express = require('express');
const { authorize, protect } = require('../middleware/authMiddleware');
const { getSettings, updateSettings } = require('../controllers/settingsController');

const router = express.Router();

router
  .route('/')
  .get(getSettings)
  .put(protect, authorize('admin'), updateSettings);

module.exports = router;
