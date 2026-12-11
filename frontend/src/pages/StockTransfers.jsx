import { useEffect, useState } from 'react'
import { getProducts } from '../services/productService'
import {
  createStockTransfer,
  getStockTransfers,
} from '../services/stockTransferService'
import { getWarehouses } from '../services/warehouseService'

function StockTransfers() {
  const [transfers, setTransfers] = useState([])
  const [products, setProducts] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [formData, setFormData] = useState({
    productId: '',
    fromWarehouseId: '',
    toWarehouseId: '',
    fromLocation: '',
    toLocation: '',
    quantity: '',
    notes: '',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getStockTransfers(),
      getProducts(),
      getWarehouses().catch(() => ({ data: [] })),
    ])
      .then(([trRes, prodRes, whRes]) => {
        if (cancelled) return
        setTransfers(trRes.data || [])
        setProducts(prodRes.data || [])
        setWarehouses(whRes.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load transfers')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function handleChange(e) {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (error) setError('')
    if (success) setSuccess('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (isSubmitting) return
    if (!formData.productId) {
      setError('Please select a product')
      return
    }
    if (
      (!formData.fromWarehouseId && !formData.fromLocation.trim()) ||
      (!formData.toWarehouseId && !formData.toLocation.trim())
    ) {
      setError('Source and destination locations or warehouses are required')
      return
    }
    if (Number(formData.quantity) < 1) {
      setError('Quantity must be at least 1')
      return
    }

    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const res = await createStockTransfer({
        productId: formData.productId,
        fromWarehouseId: formData.fromWarehouseId || null,
        toWarehouseId: formData.toWarehouseId || null,
        fromLocation: formData.fromLocation.trim(),
        toLocation: formData.toLocation.trim(),
        quantity: Number(formData.quantity),
        notes: formData.notes.trim(),
      })
      setTransfers((prev) => [res.data, ...prev])
      setSuccess(res.message || 'Stock transfer recorded')
      setFormData({
        productId: '',
        fromWarehouseId: '',
        toWarehouseId: '',
        fromLocation: '',
        toLocation: '',
        quantity: '',
        notes: '',
      })
    } catch (err) {
      setError(err.message || 'Failed to record stock transfer')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Stock Transfers</h1>
        <p className="page-subtitle">
          Transfer inventory between storage locations.
        </p>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">New Stock Transfer</h2>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success" role="status">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group form-group-full">
                <label htmlFor="productId" className="form-label">
                  Product *
                </label>
                <select
                  id="productId"
                  name="productId"
                  className="select"
                  value={formData.productId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a product</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.sku}) — Qty: {p.quantity}
                    </option>
                  ))}
                </select>
              </div>

              {warehouses.length > 0 && (
                <>
                  <div className="form-group">
                    <label htmlFor="fromWarehouseId" className="form-label">
                      From Warehouse
                    </label>
                    <select
                      id="fromWarehouseId"
                      name="fromWarehouseId"
                      className="select"
                      value={formData.fromWarehouseId}
                      onChange={handleChange}
                    >
                      <option value="">Custom location below</option>
                      {warehouses.map((w) => (
                        <option key={w._id} value={w._id}>
                          {w.name} ({w.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="toWarehouseId" className="form-label">
                      To Warehouse
                    </label>
                    <select
                      id="toWarehouseId"
                      name="toWarehouseId"
                      className="select"
                      value={formData.toWarehouseId}
                      onChange={handleChange}
                    >
                      <option value="">Custom location below</option>
                      {warehouses.map((w) => (
                        <option key={w._id} value={w._id}>
                          {w.name} ({w.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="form-group">
                <label htmlFor="fromLocation" className="form-label">
                  From Location
                </label>
                <input
                  id="fromLocation"
                  name="fromLocation"
                  type="text"
                  className="input"
                  placeholder="e.g. Main Warehouse"
                  value={formData.fromLocation}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="toLocation" className="form-label">
                  To Location *
                </label>
                <input
                  id="toLocation"
                  name="toLocation"
                  type="text"
                  className="input"
                  placeholder="e.g. Storefront A"
                  value={formData.toLocation}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="quantity" className="form-label">
                  Quantity *
                </label>
                <input
                  id="quantity"
                  name="quantity"
                  type="number"
                  min="1"
                  step="1"
                  className="input"
                  value={formData.quantity}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="notes" className="form-label">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="2"
                  className="textarea"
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
                {isSubmitting ? 'Transferring...' : 'Record Transfer'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Transfer History</h2>
            <span className="card-meta">{transfers.length} total</span>
          </div>

          {isLoading && <p className="card-meta">Loading transfers...</p>}
          {!isLoading && transfers.length === 0 && (
            <p className="card-meta">No stock transfers recorded yet.</p>
          )}
          {!isLoading && transfers.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Product</th>
                    <th>From → To</th>
                    <th>Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.map((tr) => (
                    <tr key={tr._id}>
                      <td className="table-muted">
                        {new Date(tr.createdAt).toLocaleDateString()}
                      </td>
                      <td className="table-primary">
                        {tr.product?.name || 'Product'}
                      </td>
                      <td>
                        {tr.fromLocation} → {tr.toLocation}
                      </td>
                      <td>{tr.quantity}</td>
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

export default StockTransfers
