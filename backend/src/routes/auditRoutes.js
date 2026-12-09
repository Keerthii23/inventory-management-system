const express = require('express');
const { createAuditLog, getAuditLogs } = require('../controllers/auditController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(getAuditLogs).post(require('../middleware/authMiddleware').authorize('admin'), createAuditLog);

module.exports = router;
