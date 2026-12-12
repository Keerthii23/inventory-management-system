import { useEffect, useState } from 'react'
import { getProducts } from '../services/productService'
import { adjustStock, stockIn, stockOut } from '../services/stockService'

const OPERATION_CONFIG = {
  stockIn: {
    title: 'Stock In',
    subtitle: 'Increase product stock and record incoming inventory.',
    quantityField: 'quantity',
    quantityLabel: 'Quantity to Add *',
    quantityPlaceholder: 'Enter quantity',
    productQuantityLabel: 'Current',
    submitLabel: 'Record Stock In',
    submittingLabel: 'Recording...',
    successFallback: 'Stock added successfully',
    errorFallback: 'Failed to add stock',
    notesPlaceholder: 'Optional stock-in notes...',
    service: stockIn,
  },
  stockOut: {
    title: 'Stock Out',
    subtitle: 'Deduct product stock and record outgoing inventory.',
    quantityField: 'quantity',
    quantityLabel: 'Quantity to Remove *',
    quantityPlaceholder: 'Enter quantity',
    productQuantityLabel: 'Available',
    submitLabel: 'Record Stock Out',
    submittingLabel: 'Recording...',
    successFallback: 'Stock removed successfully',
    errorFallback: 'Failed to remove stock',
    referenceLabel: 'Reference / Order Number',
    referencePlaceholder: 'e.g. SO-2026-001',
    notesPlaceholder: 'Optional stock-out notes...',
    service: stockOut,
  },
  adjustment: {
    title: 'Stock Adjustment',
    subtitle: 'Adjust inventory quantities for audits, damage, or corrections.',
    quantityField: 'newQuantity',
    quantityLabel: 'New Quantity *',
    quantityPlaceholder: 'Enter new quantity',
    productQuantityLabel: 'Current',
    submitLabel: 'Save Adjustment',
    submittingLabel: 'Adjusting...',
    successFallback: 'Stock adjusted successfully',
    errorFallback: 'Failed to adjust stock',
    reasonLabel: 'Adjustment Reason *',
    reasonPlaceholder: 'e.g. Cycle count correction, Damaged goods',
    notesPlaceholder: 'Optional adjustment notes...',
    service: adjustStock,
  },
}

function createInitialForm(mode) {
  return mode === 'adjustment'
    ? { productId: '', newQuantity: '', reason: '', notes: '' }
    : { productId: '', quantity: '', reference: '', notes: '' }
}

function InventoryOperationForm({ mode }) {
  const config = OPERATION_CONFIG[mode]
  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formData, setFormData] = useState(() => createInitialForm(mode))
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
      .catch((error) => {
        if (!cancelled) setLoadError(error.message || 'Failed to load products')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const selectedProduct = products.find((product) => product._id === formData.productId)

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((previous) => ({ ...previous, [name]: value }))
    if (errors[name]) setErrors((previous) => ({ ...previous, [name]: '' }))
    if (apiError) setApiError('')
    if (successMessage) setSuccessMessage('')
  }

  function validateForm() {
    const nextErrors = {}
    const quantity = Number(formData[config.quantityField])

    if (!formData.productId) nextErrors.productId = 'Please select a product'

    if (
      formData[config.quantityField] === '' ||
      Number.isNaN(quantity) ||
      (mode === 'adjustment' ? quantity < 0 : quantity <= 0)
    ) {
      nextErrors[config.quantityField] =
        mode === 'adjustment'
          ? 'New quantity must be 0 or greater'
          : 'Quantity must be greater than 0'
    } else if (
      mode === 'stockOut' &&
      selectedProduct &&
      quantity > selectedProduct.quantity
    ) {
      nextErrors.quantity = `Cannot exceed available stock (${selectedProduct.quantity})`
    }

    if (mode === 'adjustment' && !formData.reason.trim()) {
      nextErrors.reason = 'Adjustment reason is required'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    setApiError('')
    setSuccessMessage('')
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const payload = mode === 'adjustment'
        ? {
            productId: formData.productId,
            newQuantity: Number(formData.newQuantity),
            reason: formData.reason.trim(),
            notes: formData.notes.trim(),
          }
        : {
            productId: formData.productId,
            quantity: Number(formData.quantity),
            reference: formData.reference.trim(),
            notes: formData.notes.trim(),
          }
      const result = await config.service(payload)
      const updatedProduct = result.data?.product

      if (updatedProduct) {
        setProducts((previous) =>
          previous.map((product) =>
            product._id === updatedProduct._id ? updatedProduct : product
          )
        )
      }

      setSuccessMessage(result.message || config.successFallback)
      setFormData((previous) => ({
        ...previous,
        [config.quantityField]: '',
        ...(mode === 'adjustment'
          ? { reason: '' }
          : { reference: '' }),
        notes: '',
      }))
    } catch (error) {
      setApiError(error.message || config.errorFallback)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">{config.title}</h1>
        <p className="page-subtitle">{config.subtitle}</p>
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
            <div className="alert alert-danger" role="alert">{apiError}</div>
          )}
          {successMessage && (
            <div className="alert alert-success" role="status">{successMessage}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="productId" className="form-label">Product *</label>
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
                      {product.name} ({product.sku}) — {config.productQuantityLabel}:{' '}
                      {product.quantity} {product.unit || 'pcs'}
                    </option>
                  ))}
                </select>
                {errors.productId && (
                  <span className="field-error">{errors.productId}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor={config.quantityField} className="form-label">
                  {config.quantityLabel}
                </label>
                <input
                  id={config.quantityField}
                  name={config.quantityField}
                  type="number"
                  min={mode === 'adjustment' ? '0' : '1'}
                  step="1"
                  className={`input ${errors[config.quantityField] ? 'input-error' : ''}`}
                  placeholder={config.quantityPlaceholder}
                  value={formData[config.quantityField]}
                  onChange={handleChange}
                  required
                />
                {errors[config.quantityField] && (
                  <span className="field-error">{errors[config.quantityField]}</span>
                )}
              </div>

              {config.reasonLabel && (
                <div className="form-group form-group-full">
                  <label htmlFor="reason" className="form-label">
                    {config.reasonLabel}
                  </label>
                  <input
                    id="reason"
                    name="reason"
                    type="text"
                    className={`input ${errors.reason ? 'input-error' : ''}`}
                    placeholder={config.reasonPlaceholder}
                    value={formData.reason}
                    onChange={handleChange}
                    required
                  />
                  {errors.reason && <span className="field-error">{errors.reason}</span>}
                </div>
              )}

              {config.referenceLabel && (
                <div className="form-group form-group-full">
                  <label htmlFor="reference" className="form-label">
                    {config.referenceLabel}
                  </label>
                  <input
                    id="reference"
                    name="reference"
                    type="text"
                    className="input"
                    placeholder={config.referencePlaceholder}
                    value={formData.reference}
                    onChange={handleChange}
                  />
                </div>
              )}

              <div className="form-group form-group-full">
                <label htmlFor="notes" className="form-label">Notes</label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  className="textarea"
                  placeholder={config.notesPlaceholder}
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
                {isSubmitting ? config.submittingLabel : config.submitLabel}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}

export default InventoryOperationForm
