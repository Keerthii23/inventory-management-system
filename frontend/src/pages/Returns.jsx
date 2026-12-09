import { useEffect, useState } from 'react'
import { getProducts } from '../services/productService'
import { createReturn, getReturns } from '../services/returnService'

function Returns() {
  const [returns, setReturns] = useState([])
  const [products, setProducts] = useState([])
  const [formData, setFormData] = useState({
    productId: '',
    type: 'CUSTOMER_RETURN',
    quantity: '',
    reason: '',
    notes: '',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getReturns(), getProducts()])
      .then(([retRes, prodRes]) => {
        if (cancelled) return
        setReturns(retRes.data || [])
        setProducts(prodRes.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load returns')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    if (isSubmitting) return
    if (!formData.productId || Number(formData.quantity) < 1 || !formData.reason.trim()) {
      setError('Product, quantity (>= 1), and reason are required')
      return
    }
    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const res = await createReturn({
        productId: formData.productId,
        type: formData.type,
        quantity: Number(formData.quantity),
        reason: formData.reason.trim(),
        notes: formData.notes.trim(),
      })
      setReturns((prev) => [res.data, ...prev])
      setSuccess(res.message || 'Return recorded')
      setFormData({
        productId: '',
        type: 'CUSTOMER_RETURN',
        quantity: '',
        reason: '',
        notes: '',
      })
    } catch (err) {
      setError(err.message || 'Failed to record return')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Returns Management</h1>
        <p className="page-subtitle">Process customer and supplier returns.</p>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Record Return</h2>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="productId" className="form-label">Product *</label>
                <select
                  id="productId"
                  className="select"
                  value={formData.productId}
                  onChange={(e) => setFormData((p) => ({ ...p, productId: e.target.value }))}
                >
                  <option value="">Select product</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="type" className="form-label">Return Type *</label>
                <select
                  id="type"
                  className="select"
                  value={formData.type}
                  onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
                >
                  <option value="CUSTOMER_RETURN">Customer Return (+Stock)</option>
                  <option value="SUPPLIER_RETURN">Supplier Return (-Stock)</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="quantity" className="form-label">Quantity *</label>
                <input
                  id="quantity"
                  type="number"
                  min="1"
                  className="input"
                  value={formData.quantity}
                  onChange={(e) => setFormData((p) => ({ ...p, quantity: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="reason" className="form-label">Reason *</label>
                <input
                  id="reason"
                  type="text"
                  className="input"
                  placeholder="e.g. Defective item"
                  value={formData.reason}
                  onChange={(e) => setFormData((p) => ({ ...p, reason: e.target.value }))}
                />
              </div>
              <div className="form-group form-group-full">
                <label htmlFor="notes" className="form-label">Notes</label>
                <textarea
                  id="notes"
                  rows="2"
                  className="textarea"
                  value={formData.notes}
                  onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Record Return'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Return History</h2>
            <span className="card-meta">{returns.length} total</span>
          </div>
          {isLoading && <p className="card-meta">Loading returns...</p>}
          {!isLoading && returns.length === 0 && (
            <p className="card-meta">No returns recorded yet.</p>
          )}
          {!isLoading && returns.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Product</th>
                    <th>Type</th>
                    <th>Qty</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {returns.map((r) => (
                    <tr key={r._id}>
                      <td className="table-muted">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="table-primary">{r.product?.name || 'Product'}</td>
                      <td>{r.type}</td>
                      <td>{r.quantity}</td>
                      <td className="table-muted">{r.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default Returns
