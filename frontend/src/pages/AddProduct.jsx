import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { addProduct } from '../services/productService'
import { getSuppliers } from '../services/supplierService'
import { getWarehouses } from '../services/warehouseService'

const INITIAL_FORM_STATE = {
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

function AddProduct() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState(INITIAL_FORM_STATE)
  const [suppliers, setSuppliers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getSuppliers().catch(() => ({ data: [] })),
      getWarehouses().catch(() => ({ data: [] })),
    ]).then(([supRes, whRes]) => {
      if (cancelled) return
      setSuppliers(supRes.data || [])
      setWarehouses(whRes.data || [])
    })
    return () => {
      cancelled = true
    }
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (apiError) setApiError('')
  }

  function validateForm() {
    const newErrors = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required'
    }
    if (!formData.sku.trim()) {
      newErrors.sku = 'SKU is required'
    }
    if (!formData.category.trim()) {
      newErrors.category = 'Category is required'
    }

    if (formData.price === '' || Number.isNaN(Number(formData.price))) {
      newErrors.price = 'Price is required'
    } else if (Number(formData.price) < 0) {
      newErrors.price = 'Price cannot be negative'
    }

    if (formData.quantity === '' || Number.isNaN(Number(formData.quantity))) {
      newErrors.quantity = 'Quantity is required'
    } else if (Number(formData.quantity) < 0) {
      newErrors.quantity = 'Quantity cannot be negative'
    }

    if (
      formData.reorderLevel !== '' &&
      (Number.isNaN(Number(formData.reorderLevel)) ||
        Number(formData.reorderLevel) < 0)
    ) {
      newErrors.reorderLevel = 'Reorder level cannot be negative'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    setApiError('')
    setSuccessMessage('')

    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const payload = {
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        description: formData.description.trim(),
        category: formData.category.trim(),
        supplierId: formData.supplierId || null,
        warehouseId: formData.warehouseId || null,
        price: Number(formData.price),
        quantity: Number(formData.quantity),
        reorderLevel:
          formData.reorderLevel === '' ? 10 : Number(formData.reorderLevel),
        unit: formData.unit.trim() || 'pcs',
        expiryDate: formData.expiryDate || null,
        batchNumber: formData.batchNumber.trim(),
        lotNumber: formData.lotNumber.trim(),
        barcode: formData.barcode.trim(),
        imageUrl: formData.imageUrl.trim(),
      }

      const result = await addProduct(payload)
      setSuccessMessage(result.message || 'Product created successfully')
      setFormData(INITIAL_FORM_STATE)
      setTimeout(() => {
        navigate('/products')
      }, 800)
    } catch (error) {
      setApiError(error.message || 'Failed to create product')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Add Product</h1>
          <p className="page-subtitle">
            Create a new product in your inventory catalog.
          </p>
        </div>
        <Link to="/products" className="btn btn-secondary">
          Back to Products
        </Link>
      </div>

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

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="name" className="form-label">
                Product Name *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                className={`input ${errors.name ? 'input-error' : ''}`}
                placeholder="e.g. Wireless Barcode Scanner"
                value={formData.name}
                onChange={handleChange}
                required
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="sku" className="form-label">
                SKU *
              </label>
              <input
                id="sku"
                name="sku"
                type="text"
                className={`input ${errors.sku ? 'input-error' : ''}`}
                placeholder="e.g. ELC-1042"
                value={formData.sku}
                onChange={handleChange}
                required
              />
              {errors.sku && <span className="field-error">{errors.sku}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="category" className="form-label">
                Category *
              </label>
              <input
                id="category"
                name="category"
                type="text"
                className={`input ${errors.category ? 'input-error' : ''}`}
                placeholder="e.g. Electronics"
                value={formData.category}
                onChange={handleChange}
                required
              />
              {errors.category && (
                <span className="field-error">{errors.category}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="supplierId" className="form-label">
                Supplier
              </label>
              <select
                id="supplierId"
                name="supplierId"
                className="select"
                value={formData.supplierId}
                onChange={handleChange}
              >
                <option value="">Select a supplier (optional)</option>
                {suppliers.map((sup) => (
                  <option key={sup._id} value={sup._id}>
                    {sup.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="warehouseId" className="form-label">
                Warehouse
              </label>
              <select
                id="warehouseId"
                name="warehouseId"
                className="select"
                value={formData.warehouseId}
                onChange={handleChange}
              >
                <option value="">Select a warehouse (optional)</option>
                {warehouses.map((wh) => (
                  <option key={wh._id} value={wh._id}>
                    {wh.name} ({wh.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="price" className="form-label">
                Price *
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                className={`input ${errors.price ? 'input-error' : ''}`}
                placeholder="0.00"
                value={formData.price}
                onChange={handleChange}
                required
              />
              {errors.price && (
                <span className="field-error">{errors.price}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="quantity" className="form-label">
                Quantity *
              </label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                min="0"
                step="1"
                className={`input ${errors.quantity ? 'input-error' : ''}`}
                placeholder="0"
                value={formData.quantity}
                onChange={handleChange}
                required
              />
              {errors.quantity && (
                <span className="field-error">{errors.quantity}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reorderLevel" className="form-label">
                Reorder Level
              </label>
              <input
                id="reorderLevel"
                name="reorderLevel"
                type="number"
                min="0"
                step="1"
                className={`input ${errors.reorderLevel ? 'input-error' : ''}`}
                placeholder="10"
                value={formData.reorderLevel}
                onChange={handleChange}
              />
              {errors.reorderLevel && (
                <span className="field-error">{errors.reorderLevel}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="unit" className="form-label">
                Unit
              </label>
              <input
                id="unit"
                name="unit"
                type="text"
                className="input"
                placeholder="pcs"
                value={formData.unit}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="expiryDate" className="form-label">
                Expiry Date
              </label>
              <input
                id="expiryDate"
                name="expiryDate"
                type="date"
                className="input"
                value={formData.expiryDate}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="batchNumber" className="form-label">
                Batch Number
              </label>
              <input
                id="batchNumber"
                name="batchNumber"
                type="text"
                className="input"
                placeholder="e.g. BATCH-2026-A"
                value={formData.batchNumber}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="lotNumber" className="form-label">
                Lot Number
              </label>
              <input
                id="lotNumber"
                name="lotNumber"
                type="text"
                className="input"
                placeholder="e.g. LOT-001"
                value={formData.lotNumber}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="barcode" className="form-label">
                Barcode
              </label>
              <input
                id="barcode"
                name="barcode"
                type="text"
                className="input"
                placeholder="e.g. 8901234567890"
                value={formData.barcode}
                onChange={handleChange}
              />
            </div>

            <div className="form-group form-group-full">
              <label htmlFor="imageUrl" className="form-label">
                Product Image URL
              </label>
              <input
                id="imageUrl"
                name="imageUrl"
                type="url"
                className="input"
                placeholder="https://example.com/product.png"
                value={formData.imageUrl}
                onChange={handleChange}
              />
              {formData.imageUrl.trim() && (
                <img
                  src={formData.imageUrl.trim()}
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
              <label htmlFor="description" className="form-label">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows="3"
                className="textarea"
                placeholder="Optional product description..."
                value={formData.description}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-actions">
            <Link to="/products" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

export default AddProduct
