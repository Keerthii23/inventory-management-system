import { Link } from 'react-router-dom'

function getSafeImageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const parsedUrl = new URL(value.trim())
    return parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:'
      ? parsedUrl.href
      : ''
  } catch {
    return ''
  }
}

function ProductForm({
  mode,
  formData,
  errors,
  suppliers,
  warehouses,
  onChange,
  onSubmit,
  isSubmitting,
  apiError,
  successMessage,
}) {
  const isEditing = mode === 'edit'
  const previewImageUrl = getSafeImageUrl(formData.imageUrl)

  return (
    <div className="card form-card">
      {apiError && (
        <div className="alert alert-danger" role="alert">
          {apiError}
        </div>
      )}
      {successMessage && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}

      <form onSubmit={onSubmit} noValidate>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="name" className="form-label">Product Name *</label>
            <input
              id="name"
              name="name"
              type="text"
              className={`input ${errors.name ? 'input-error' : ''}`}
              placeholder={isEditing ? undefined : 'e.g. Wireless Barcode Scanner'}
              value={formData.name}
              onChange={onChange}
              required
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="sku" className="form-label">SKU *</label>
            <input
              id="sku"
              name="sku"
              type="text"
              className={`input ${errors.sku ? 'input-error' : ''}`}
              placeholder={isEditing ? undefined : 'e.g. ELC-1042'}
              value={formData.sku}
              onChange={onChange}
              required
            />
            {errors.sku && <span className="field-error">{errors.sku}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="category" className="form-label">Category *</label>
            <input
              id="category"
              name="category"
              type="text"
              className={`input ${errors.category ? 'input-error' : ''}`}
              placeholder={isEditing ? undefined : 'e.g. Electronics'}
              value={formData.category}
              onChange={onChange}
              required
            />
            {errors.category && <span className="field-error">{errors.category}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="supplierId" className="form-label">Supplier</label>
            <select
              id="supplierId"
              name="supplierId"
              className="select"
              value={formData.supplierId}
              onChange={onChange}
            >
              <option value="">Select a supplier (optional)</option>
              {suppliers.map((supplier) => (
                <option key={supplier._id} value={supplier._id}>{supplier.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="warehouseId" className="form-label">Warehouse</label>
            <select
              id="warehouseId"
              name="warehouseId"
              className="select"
              value={formData.warehouseId}
              onChange={isEditing ? undefined : onChange}
              disabled={isEditing}
            >
              <option value="">Select a warehouse (optional)</option>
              {warehouses.map((warehouse) => (
                <option key={warehouse._id} value={warehouse._id}>
                  {warehouse.name} ({warehouse.code})
                </option>
              ))}
            </select>
            {isEditing && (
              <p className="page-subtitle">
                Use Stock Transfers to move inventory between warehouses.
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="price" className="form-label">Price *</label>
            <input
              id="price"
              name="price"
              type="number"
              min="0"
              step="0.01"
              className={`input ${errors.price ? 'input-error' : ''}`}
              placeholder={isEditing ? undefined : '0.00'}
              value={formData.price}
              onChange={onChange}
              required
            />
            {errors.price && <span className="field-error">{errors.price}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="quantity" className="form-label">Quantity *</label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              min="0"
              step="1"
              className={`input ${errors.quantity ? 'input-error' : ''}`}
              placeholder={isEditing ? undefined : '0'}
              value={formData.quantity}
              onChange={isEditing ? undefined : onChange}
              readOnly={isEditing}
              required={!isEditing}
              aria-describedby={isEditing ? 'quantity-help' : undefined}
            />
            {errors.quantity && <span className="field-error">{errors.quantity}</span>}
            {isEditing && (
              <p id="quantity-help" className="page-subtitle">
                Use Stock In, Stock Out, or Stock Adjustment to change inventory quantity.
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reorderLevel" className="form-label">Reorder Level</label>
            <input
              id="reorderLevel"
              name="reorderLevel"
              type="number"
              min="0"
              step="1"
              className={`input ${errors.reorderLevel ? 'input-error' : ''}`}
              placeholder={isEditing ? undefined : '10'}
              value={formData.reorderLevel}
              onChange={onChange}
            />
            {errors.reorderLevel && (
              <span className="field-error">{errors.reorderLevel}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="unit" className="form-label">Unit</label>
            <input
              id="unit"
              name="unit"
              type="text"
              className="input"
              placeholder={isEditing ? undefined : 'pcs'}
              value={formData.unit}
              onChange={onChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="expiryDate" className="form-label">Expiry Date</label>
            <input
              id="expiryDate"
              name="expiryDate"
              type="date"
              className="input"
              value={formData.expiryDate}
              onChange={onChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="batchNumber" className="form-label">Batch Number</label>
            <input
              id="batchNumber"
              name="batchNumber"
              type="text"
              className="input"
              placeholder={isEditing ? undefined : 'e.g. BATCH-2026-A'}
              value={formData.batchNumber}
              onChange={onChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="lotNumber" className="form-label">Lot Number</label>
            <input
              id="lotNumber"
              name="lotNumber"
              type="text"
              className="input"
              placeholder={isEditing ? undefined : 'e.g. LOT-001'}
              value={formData.lotNumber}
              onChange={onChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="barcode" className="form-label">Barcode</label>
            <input
              id="barcode"
              name="barcode"
              type="text"
              className="input"
              placeholder={isEditing ? undefined : 'e.g. 8901234567890'}
              value={formData.barcode}
              onChange={onChange}
            />
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="imageUrl" className="form-label">Product Image URL</label>
            <input
              id="imageUrl"
              name="imageUrl"
              type="url"
              className="input"
              placeholder={isEditing ? undefined : 'https://example.com/product.png'}
              value={formData.imageUrl}
              onChange={onChange}
            />
            {previewImageUrl && (
              <img
                src={previewImageUrl}
                alt="Product preview"
                style={{
                  marginTop: '8px',
                  maxWidth: '96px',
                  maxHeight: '96px',
                  borderRadius: '6px',
                  objectFit: 'cover',
                }}
              />
            )}
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="description" className="form-label">Description</label>
            <textarea
              id="description"
              name="description"
              rows="3"
              className="textarea"
              placeholder={isEditing ? undefined : 'Optional product description...'}
              value={formData.description}
              onChange={onChange}
            />
          </div>
        </div>

        <div className="form-actions">
          <Link to="/products" className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting
              ? isEditing ? 'Updating...' : 'Saving...'
              : isEditing ? 'Save Changes' : 'Add Product'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default ProductForm
