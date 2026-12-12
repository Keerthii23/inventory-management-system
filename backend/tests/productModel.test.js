const test = require('node:test');
const assert = require('node:assert/strict');
const Product = require('../src/models/Product');

function buildValidProduct(overrides = {}) {
  return new Product({
    name: 'Wireless Mouse',
    sku: 'MOUSE-100',
    category: 'Accessories',
    price: 799,
    quantity: 12,
    ...overrides,
  });
}

test('Product model accepts a valid product', () => {
  const error = buildValidProduct().validateSync();
  assert.equal(error, undefined);
});

test('Product model requires name, SKU, category, and price', () => {
  const product = new Product({});
  const error = product.validateSync();

  assert.ok(error);
  assert.ok(error.errors.name);
  assert.ok(error.errors.sku);
  assert.ok(error.errors.category);
  assert.ok(error.errors.price);
});

test('Product model trims product text fields', () => {
  const product = buildValidProduct({
    name: '  Wireless Mouse  ',
    sku: '  MOUSE-100  ',
    category: '  Accessories  ',
    description: '  Ergonomic mouse  ',
  });

  assert.equal(product.validateSync(), undefined);
  assert.equal(product.name, 'Wireless Mouse');
  assert.equal(product.sku, 'MOUSE-100');
  assert.equal(product.category, 'Accessories');
  assert.equal(product.description, 'Ergonomic mouse');
});

test('Product model applies inventory defaults', () => {
  const product = buildValidProduct({ quantity: undefined });

  assert.equal(product.validateSync(), undefined);
  assert.equal(product.quantity, 0);
  assert.equal(product.reservedQuantity, 0);
  assert.equal(product.reorderLevel, 10);
  assert.equal(product.unit, 'pcs');
  assert.equal(product.supplier, '');
  assert.equal(product.supplierId, null);
  assert.equal(product.warehouseId, null);
});

test('Product model accepts zero as a valid price and quantity', () => {
  const product = buildValidProduct({ price: 0, quantity: 0, reorderLevel: 0 });
  assert.equal(product.validateSync(), undefined);
});

test('Product model rejects a negative price', () => {
  const error = buildValidProduct({ price: -1 }).validateSync();
  assert.ok(error.errors.price);
  assert.match(error.errors.price.message, /Price cannot be negative/);
});

test('Product model rejects a negative quantity', () => {
  const error = buildValidProduct({ quantity: -1 }).validateSync();
  assert.ok(error.errors.quantity);
  assert.match(error.errors.quantity.message, /Quantity cannot be negative/);
});

test('Product model rejects a negative reorder level', () => {
  const error = buildValidProduct({ reorderLevel: -1 }).validateSync();
  assert.ok(error.errors.reorderLevel);
  assert.match(error.errors.reorderLevel.message, /Reorder level cannot be negative/);
});

test('Product model rejects a negative reserved quantity', () => {
  const error = buildValidProduct({ reservedQuantity: -1 }).validateSync();
  assert.ok(error.errors.reservedQuantity);
  assert.match(error.errors.reservedQuantity.message, /Reserved quantity cannot be negative/);
});

test('Product model allows optional expiry and tracking fields to use defaults', () => {
  const product = buildValidProduct();

  assert.equal(product.validateSync(), undefined);
  assert.equal(product.expiryDate, null);
  assert.equal(product.batchNumber, '');
  assert.equal(product.lotNumber, '');
  assert.equal(product.barcode, '');
  assert.equal(product.imageUrl, '');
});
