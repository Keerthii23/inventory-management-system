import { useEffect, useState } from 'react'
import { getProducts } from '../services/productService'
import {
  createReservation,
  fulfillReservation,
  getReservations,
  releaseReservation,
} from '../services/reservationService'

function Reservations() {
  const [reservations, setReservations] = useState([])
  const [products, setProducts] = useState([])
  const [formData, setFormData] = useState({
    productId: '',
    quantity: '',
    reservedFor: '',
    notes: '',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getReservations(), getProducts()])
      .then(([resData, prodData]) => {
        if (cancelled) return
        setReservations(resData.data || [])
        setProducts(prodData.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load reservations')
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
    if (!formData.productId || Number(formData.quantity) < 1 || !formData.reservedFor.trim()) {
      setError('Product, quantity (>= 1), and reserved-for reference are required')
      return
    }
    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const res = await createReservation({
        productId: formData.productId,
        quantity: Number(formData.quantity),
        reservedFor: formData.reservedFor.trim(),
        notes: formData.notes.trim(),
      })
      setReservations((prev) => [res.data, ...prev])
      setSuccess(res.message || 'Stock reserved')
      setFormData({ productId: '', quantity: '', reservedFor: '', notes: '' })
    } catch (err) {
      setError(err.message || 'Failed to reserve stock')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleAction(id, action) {
    setError('')
    try {
      const res =
        action === 'release'
          ? await releaseReservation(id)
          : await fulfillReservation(id)
      setReservations((prev) => prev.map((r) => (r._id === id ? res.data : r)))
    } catch (err) {
      setError(err.message || 'Action failed')
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Inventory Reservations</h1>
        <p className="page-subtitle">Reserve stock for upcoming orders and releases.</p>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Reserve Stock</h2>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group form-group-full">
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
                      {p.name} ({p.sku}) — Avail: {p.quantity - (p.reservedQuantity || 0)}
                    </option>
                  ))}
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
                <label htmlFor="reservedFor" className="form-label">Reserved For *</label>
                <input
                  id="reservedFor"
                  type="text"
                  className="input"
                  placeholder="e.g. Order #1002"
                  value={formData.reservedFor}
                  onChange={(e) => setFormData((p) => ({ ...p, reservedFor: e.target.value }))}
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
                {isSubmitting ? 'Reserving...' : 'Reserve Stock'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Reservations</h2>
            <span className="card-meta">{reservations.length} total</span>
          </div>
          {isLoading && <p className="card-meta">Loading reservations...</p>}
          {!isLoading && reservations.length === 0 && (
            <p className="card-meta">No reservations yet.</p>
          )}
          {!isLoading && reservations.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>For</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.map((r) => (
                    <tr key={r._id}>
                      <td className="table-primary">{r.product?.name || 'Product'}</td>
                      <td>{r.quantity}</td>
                      <td>{r.reservedFor}</td>
                      <td>{r.status}</td>
                      <td>
                        {r.status === 'ACTIVE' ? (
                          <div className="table-actions">
                            <button
                              type="button"
                              className="card-link"
                              style={{ background: 'none', border: 'none' }}
                              onClick={() => handleAction(r._id, 'fulfill')}
                            >
                              Fulfill
                            </button>
                            <button
                              type="button"
                              className="btn-link-danger"
                              onClick={() => handleAction(r._id, 'release')}
                            >
                              Release
                            </button>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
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

export default Reservations
