function validateProductPriceRange({ minPrice, maxPrice } = {}) {
  const values = {};

  for (const [field, value] of Object.entries({ minPrice, maxPrice })) {
    if (value === undefined || value === '') continue;
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return `${field} must be a valid number greater than or equal to 0`;
    }
    values[field] = parsed;
  }

  if (
    values.minPrice !== undefined &&
    values.maxPrice !== undefined &&
    values.minPrice > values.maxPrice
  ) {
    return 'minPrice cannot be greater than maxPrice';
  }

  return null;
}

module.exports = { validateProductPriceRange };
