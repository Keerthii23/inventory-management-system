function validateStockAdjustment(targetQuantity, reservedQuantity = 0) {
  if (!Number.isFinite(targetQuantity) || targetQuantity < 0) {
    return 'New quantity must be 0 or greater';
  }
  if (targetQuantity < reservedQuantity) {
    return `New quantity cannot be less than reserved stock (${reservedQuantity})`;
  }
  return null;
}

function getAvailableQuantity(quantity, reservedQuantity = 0) {
  return Math.max(0, Number(quantity || 0) - Number(reservedQuantity || 0));
}

module.exports = { validateStockAdjustment, getAvailableQuantity };
