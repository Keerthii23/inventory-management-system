function sendDuplicateKeyConflict(res, error, message) {
  if (error?.code !== 11000) return false;

  res.status(409).json({
    success: false,
    message,
  });
  return true;
}

module.exports = { sendDuplicateKeyConflict };
