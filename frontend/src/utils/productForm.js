export const INITIAL_PRODUCT_FORM_STATE = {
  name: '',
  sku: '',
  description: '',
  category: '',
  supplierId: '',
  warehouseId: '',
  price: '',
  quantity: '',
  reorderLevel: '10',
  unit: 'pcs',
  expiryDate: '',
  batchNumber: '',
  lotNumber: '',
  barcode: '',
  imageUrl: '',
}

export function validateProductForm(formData, { requireQuantity = false } = {}) {
  const errors = {}

  if (!formData.name.trim()) errors.name = 'Product name is required'
  if (!formData.sku.trim()) errors.sku = 'SKU is required'
  if (!formData.category.trim()) errors.category = 'Category is required'

  if (formData.price === '' || Number.isNaN(Number(formData.price))) {
    errors.price = 'Price is required'
  } else if (Number(formData.price) < 0) {
    errors.price = 'Price cannot be negative'
  }

  if (requireQuantity) {
    if (formData.quantity === '' || Number.isNaN(Number(formData.quantity))) {
      errors.quantity = 'Quantity is required'
    } else if (Number(formData.quantity) < 0) {
      errors.quantity = 'Quantity cannot be negative'
    }
  }

  if (
    formData.reorderLevel !== '' &&
    (Number.isNaN(Number(formData.reorderLevel)) ||
      Number(formData.reorderLevel) < 0)
  ) {
    errors.reorderLevel = 'Reorder level cannot be negative'
  }

  return errors
}

export function buildProductPayload(
  formData,
  { includeQuantity = false, includeWarehouse = false } = {}
) {
  const payload = {
    name: formData.name.trim(),
    sku: formData.sku.trim(),
    description: formData.description.trim(),
    category: formData.category.trim(),
    supplierId: formData.supplierId || null,
    price: Number(formData.price),
    reorderLevel:
      formData.reorderLevel === '' ? 10 : Number(formData.reorderLevel),
    unit: formData.unit.trim() || 'pcs',
    expiryDate: formData.expiryDate || null,
    batchNumber: formData.batchNumber.trim(),
    lotNumber: formData.lotNumber.trim(),
    barcode: formData.barcode.trim(),
    imageUrl: formData.imageUrl.trim(),
  }

  if (includeQuantity) payload.quantity = Number(formData.quantity)
  if (includeWarehouse) payload.warehouseId = formData.warehouseId || null

  return payload
}

export function mapProductToFormData(product) {
  return {
    ...INITIAL_PRODUCT_FORM_STATE,
    name: product.name || '',
    sku: product.sku || '',
    description: product.description || '',
    category: product.category || '',
    supplierId: product.supplierId || '',
    warehouseId: product.warehouseId || '',
    price: product.price !== undefined ? String(product.price) : '',
    quantity: product.quantity !== undefined ? String(product.quantity) : '',
    reorderLevel:
      product.reorderLevel !== undefined ? String(product.reorderLevel) : '10',
    unit: product.unit || 'pcs',
    expiryDate: product.expiryDate ? product.expiryDate.slice(0, 10) : '',
    batchNumber: product.batchNumber || '',
    lotNumber: product.lotNumber || '',
    barcode: product.barcode || '',
    imageUrl: product.imageUrl || '',
  }
}
