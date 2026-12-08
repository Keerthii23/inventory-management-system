import { useEffect, useState } from 'react'
import { getProducts } from '../services/productService'
import { adjustStock } from '../services/stockService'

function StockAdjustment() {
  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formData, setFormData] = useState({
    productId: '',
    newQuantity: '',
    reason: '',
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
    const qty = Number(formData.newQuantity)
    if (formData.newQuantity === '' || Number.isNaN(qty) || qty < 0) {
      newErrors.newQuantity = 'New quantity must be 0 or greater'
    }
    if (!formData.reason.trim()) {
      newErrors.reason = 'Adjustment reason is required'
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
      const result = await adjustStock({
        productId: formData.productId,
        newQuantity: Number(formData.newQuantity),
        reason: formData.reason.trim(),
        notes: formData.notes.trim(),
      })

      const updatedProduct = result.data?.product
      if (updatedProduct) {
        setProducts((prev) =>
          prev.map((p) => (p._id === updatedProduct._id ? updatedProduct : p))
        )
      }

      setSuccessMessage(result.message || 'Stock adjusted successfully')
      setFormData((prev) => ({
        ...prev,
        newQuantity: '',
        reason: '',
        notes: '',
      }))
    } catch (error) {
      setApiError(error.message || 'Failed to adjust stock')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Stock Adjustment</h1>
        <p className="page-subtitle">
          Adjust inventory quantities for audits, damage, or corrections.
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
                      {product.name} ({product.sku}) — Current:{' '}
                      {product.quantity} {product.unit || 'pcs'}
                    </option>
                  ))}
                </select>
                {errors.productId && (
                  <span className="field-error">{errors.productId}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="newQuantity" className="form-label">
                  New Quantity *
                </label>
                <input
                  id="newQuantity"
                  name="newQuantity"
                  type="number"
                  min="0"
                  step="1"
                  className={`input ${errors.newQuantity ? 'input-error' : ''}`}
                  placeholder="Enter new quantity"
                  value={formData.newQuantity}
                  onChange={handleChange}
                  required
                />
                {errors.newQuantity && (
                  <span className="field-error">{errors.newQuantity}</span>
                )}
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="reason" className="form-label">
                  Adjustment Reason *
                </label>
                <input
                  id="reason"
                  name="reason"
                  type="text"
                  className={`input ${errors.reason ? 'input-error' : ''}`}
                  placeholder="e.g. Cycle count correction, Damaged goods"
                  value={formData.reason}
                  onChange={handleChange}
                  required
                />
                {errors.reason && (
                  <span className="field-error">{errors.reason}</span>
                )}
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
                  placeholder="Optional adjustment notes..."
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
                {isSubmitting ? 'Adjusting...' : 'Save Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}

export default StockAdjustment
