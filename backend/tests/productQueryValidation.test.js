const test = require('node:test');
const assert = require('node:assert/strict');
const { validateProductPriceRange } = require('../src/utils/productQueryValidation');

test('accepts a valid inclusive product price range', () => {
  assert.equal(validateProductPriceRange({ minPrice: '10', maxPrice: '25.5' }), null);
});

test('accepts either price bound independently', () => {
  assert.equal(validateProductPriceRange({ minPrice: '0' }), null);
  assert.equal(validateProductPriceRange({ maxPrice: '100' }), null);
});

test('rejects negative, non-numeric, and infinite price bounds', () => {
  assert.match(validateProductPriceRange({ minPrice: '-1' }), /minPrice/);
  assert.match(validateProductPriceRange({ maxPrice: 'abc' }), /maxPrice/);
  assert.match(validateProductPriceRange({ minPrice: 'Infinity' }), /minPrice/);
});

test('rejects a minimum price greater than the maximum', () => {
  assert.equal(
    validateProductPriceRange({ minPrice: '50', maxPrice: '20' }),
    'minPrice cannot be greater than maxPrice'
  );
});

test('accepts an empty price range', () => {
  assert.equal(validateProductPriceRange({}), null);
});
