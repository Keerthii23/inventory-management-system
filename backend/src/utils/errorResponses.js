function sendDuplicateKeyConflict(res, error, message) {
  if (error?.code !== 11000) return false;

  res.status(409).json({
    success: false,
    message,
  });
  return true;
}

function sendValidationError(res, error) {
  if (error?.name !== 'ValidationError') return false;

  const message = Object.values(error.errors || {})
    .map((validationError) => validationError.message)
    .join(', ');
  res.status(400).json({ success: false, message });
  return true;
}

module.exports = { sendDuplicateKeyConflict, sendValidationError };
