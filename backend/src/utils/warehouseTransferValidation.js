function validateWarehouseTransfer({
  quantity,
  productQuantity,
  fromWarehouseId,
  toWarehouseId,
  productWarehouseId,
}) {
  const involvesWarehouse = Boolean(fromWarehouseId || toWarehouseId);
  if (!involvesWarehouse) return null;

  if (productWarehouseId && !fromWarehouseId) {
    return 'Select the product current warehouse as the source warehouse';
  }
  if (
    fromWarehouseId &&
    String(productWarehouseId || '') !== String(fromWarehouseId)
  ) {
    return 'Selected source warehouse does not match the product assigned warehouse';
  }
  if (quantity !== productQuantity) {
    return 'This product is tracked in one warehouse; transfer its full available quantity';
  }
  return null;
}

module.exports = { validateWarehouseTransfer };
