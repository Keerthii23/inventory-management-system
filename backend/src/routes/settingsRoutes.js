const express = require('express');
const { authorize, protect } = require('../middleware/authMiddleware');
const { getSettings, updateSettings } = require('../controllers/settingsController');

const router = express.Router();
router.use(protect);

router
  .route('/')
  .get(getSettings)
  .put(authorize('admin'), updateSettings);

module.exports = router;
