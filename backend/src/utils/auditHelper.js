const AuditLog = require('../models/AuditLog');

async function recordAudit({ action, entityType, entityId = '', details = '', req = null }) {
  try {
    const actor = req?.user?.email || req?.user?.name || 'System';
    await AuditLog.create({
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      details,
      actor,
    });
  } catch (err) {
    // Non-blocking audit logging
    console.error('Audit log error:', err.message);
  }
}

module.exports = { recordAudit };
