const express = require('express');
const { createAuditLog, getAuditLogs } = require('../controllers/auditController');

const router = express.Router();

router.route('/').get(getAuditLogs).post(createAuditLog);

module.exports = router;
