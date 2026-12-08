import { useEffect, useState } from 'react'
import { getProducts } from '../services/productService'
import { stockOut } from '../services/stockService'

function StockOut() {
  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formData, setFormData] = useState({
    productId: '',
    quantity: '',
    reference: '',
    notes: '',
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    getProducts()
      .then((result) => {
        if (!cancelled) setProducts(result.data || [])
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || 'Failed to load products')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const selectedProduct = products.find((p) => p._id === formData.productId)

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
    if (apiError) setApiError('')
    if (successMessage) setSuccessMessage('')
  }

  function validateForm() {
    const newErrors = {}
    if (!formData.productId) newErrors.productId = 'Please select a product'
    const qty = Number(formData.quantity)
    if (formData.quantity === '' || Number.isNaN(qty) || qty <= 0) {
      newErrors.quantity = 'Quantity must be greater than 0'
    } else if (selectedProduct && qty > selectedProduct.quantity) {
      newErrors.quantity = `Cannot exceed available stock (${selectedProduct.quantity})`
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
      const result = await stockOut({
        productId: formData.productId,
        quantity: Number(formData.quantity),
        reference: formData.reference.trim(),
        notes: formData.notes.trim(),
      })

      const updatedProduct = result.data?.product
      if (updatedProduct) {
        setProducts((prev) =>
          prev.map((p) => (p._id === updatedProduct._id ? updatedProduct : p))
        )
      }

      setSuccessMessage(result.message || 'Stock removed successfully')
      setFormData((prev) => ({
        ...prev,
        quantity: '',
        reference: '',
        notes: '',
      }))
    } catch (error) {
      setApiError(error.message || 'Failed to remove stock')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Stock Out</h1>
        <p className="page-subtitle">
          Deduct product stock and record outgoing inventory.
        </p>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading products...</p>
        </div>
      )}

      {!isLoading && loadError && (
        <div className="card state-card">
          <p className="field-error">{loadError}</p>
        </div>
      )}

      {!isLoading && !loadError && (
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
                <label htmlFor="productId" className="form-label">
                  Product *
                </label>
                <select
                  id="productId"
                  name="productId"
                  className={`select ${errors.productId ? 'input-error' : ''}`}
                  value={formData.productId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a product</option>
                  {products.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name} ({product.sku}) — Available:{' '}
                      {product.quantity} {product.unit || 'pcs'}
                    </option>
                  ))}
                </select>
                {errors.productId && (
                  <span className="field-error">{errors.productId}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="quantity" className="form-label">
                  Quantity to Remove *
                </label>
                <input
                  id="quantity"
                  name="quantity"
                  type="number"
                  min="1"
                  step="1"
                  className={`input ${errors.quantity ? 'input-error' : ''}`}
                  placeholder="Enter quantity"
                  value={formData.quantity}
                  onChange={handleChange}
                  required
                />
                {errors.quantity && (
                  <span className="field-error">{errors.quantity}</span>
                )}
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="reference" className="form-label">
                  Reference / Order Number
                </label>
                <input
                  id="reference"
                  name="reference"
                  type="text"
                  className="input"
                  placeholder="e.g. SO-2026-001"
                  value={formData.reference}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="notes" className="form-label">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  className="textarea"
                  placeholder="Optional stock-out notes..."
                  value={formData.notes}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Recording...' : 'Record Stock Out'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}

export default StockOut
