const AuditLog = require('../models/AuditLog');

async function getAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    return next(error);
  }
}

async function createAuditLog(req, res, next) {
  try {
    const { action, entityType, entityId, details, actor } = req.body;
    if (!action || !entityType) {
      return res.status(400).json({
        success: false,
        message: 'action and entityType are required',
      });
    }
    const log = await AuditLog.create({
      action: String(action).trim(),
      entityType: String(entityType).trim(),
      entityId: entityId ? String(entityId).trim() : '',
      details: details ? String(details).trim() : '',
      actor: actor ? String(actor).trim() : 'System',
    });
    return res.status(201).json({ success: true, data: log });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getAuditLogs, createAuditLog };
