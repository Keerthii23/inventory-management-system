function aggregateCustomerOrderItems(items) {
  const grouped = new Map();
  for (const item of items) {
    const productId = String(item.product);
    const existing = grouped.get(productId);
    if (existing) {
      existing.quantity += Number(item.quantity);
    } else {
      grouped.set(productId, {
        product: item.product,
        quantity: Number(item.quantity),
      });
    }
  }
  return [...grouped.values()];
}

function getCustomerOrderTransitionError(order) {
  if (!order) return { statusCode: 404, message: 'Order not found' };
  if (order.status !== 'PENDING') {
    return { statusCode: 409, message: 'Only pending orders can be fulfilled' };
  }
  return null;
}

module.exports = {
  aggregateCustomerOrderItems,
  getCustomerOrderTransitionError,
};
