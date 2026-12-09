const Setting = require('../models/Setting');

async function getSettings(req, res, next) {
  try {
    let setting = await Setting.findOne();
    if (!setting) {
      setting = await Setting.create({});
    }
    return res.status(200).json({ success: true, data: setting });
  } catch (error) {
    return next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { companyName, currency, defaultReorderLevel, expiryAlertDays } = req.body;

    if (
      defaultReorderLevel !== undefined &&
      Number(defaultReorderLevel) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Default reorder level cannot be negative',
      });
    }

    if (expiryAlertDays !== undefined && Number(expiryAlertDays) < 1) {
      return res.status(400).json({
        success: false,
        message: 'Expiry alert days must be at least 1',
      });
    }

    let setting = await Setting.findOne();
    if (!setting) {
      setting = new Setting({});
    }

    if (companyName !== undefined) setting.companyName = String(companyName).trim();
    if (currency !== undefined) setting.currency = String(currency).trim().toUpperCase();
    if (defaultReorderLevel !== undefined) {
      setting.defaultReorderLevel = Number(defaultReorderLevel);
    }
    if (expiryAlertDays !== undefined) {
      setting.expiryAlertDays = Number(expiryAlertDays);
    }

    await setting.save();

    return res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
      data: setting,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getSettings, updateSettings };
