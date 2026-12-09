const { isValidObjectId } = require('./validators');

function buildGoodsReceiptPlan(orderItems, requestedItems) {
  const hasRequestedItems = requestedItems !== undefined;
  const requestedByProduct = new Map();

  if (hasRequestedItems) {
    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      return { error: 'At least one goods-receipt item is required' };
    }

    for (const requested of requestedItems) {
      const productId = requested?.product ? String(requested.product) : '';
      const quantity = Number(requested?.receivedQuantity);

      if (!isValidObjectId(productId)) {
        return { error: 'Each goods-receipt item must contain a valid product ID' };
      }
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return { error: 'Received quantities must be greater than 0' };
      }
      if (requestedByProduct.has(productId)) {
        return { error: 'A product can appear only once in a goods receipt' };
      }

      const matchingItems = orderItems.filter(
        (item) => String(item.product) === productId
      );
      if (matchingItems.length === 0) {
        return { error: 'A goods-receipt product is not part of this purchase order' };
      }

      const remaining = matchingItems.reduce(
        (sum, item) => sum + Math.max(0, item.quantity - (item.receivedQuantity || 0)),
        0
      );
      if (quantity > remaining) {
        return { error: `Received quantity exceeds the remaining quantity for product ${productId}` };
      }

      requestedByProduct.set(productId, quantity);
    }
  }

  const plan = [];
  for (const item of orderItems) {
    const productId = String(item.product);
    const remaining = Math.max(0, item.quantity - (item.receivedQuantity || 0));
    if (remaining === 0) continue;

    const requested = hasRequestedItems
      ? requestedByProduct.get(productId) || 0
      : remaining;
    const quantity = Math.min(remaining, requested);
    if (quantity > 0) {
      plan.push({ item, productId, quantity });
      if (hasRequestedItems) {
        requestedByProduct.set(productId, requested - quantity);
      }
    }
  }

  const unallocated = [...requestedByProduct.values()].some((quantity) => quantity > 0);
  if (unallocated) {
    return { error: 'Unable to allocate the requested receipt quantities to purchase-order items' };
  }
  if (plan.length === 0) {
    return { error: 'No remaining quantities are available to receive' };
  }

  return { plan };
}

module.exports = { buildGoodsReceiptPlan };
