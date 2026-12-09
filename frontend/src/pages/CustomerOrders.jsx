import { useEffect, useState } from 'react'
import {
  createCustomerOrder,
  fulfillCustomerOrder,
  getCustomerOrders,
} from '../services/customerOrderService'
import { getProducts } from '../services/productService'

function CustomerOrders() {
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [formData, setFormData] = useState({
    orderNumber: '',
    customerName: '',
    product: '',
    quantity: '',
    notes: '',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getCustomerOrders(), getProducts()])
      .then(([ordRes, prodRes]) => {
        if (cancelled) return
        setOrders(ordRes.data || [])
        setProducts(prodRes.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load customer orders')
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
    if (!formData.orderNumber.trim() || !formData.customerName.trim() || !formData.product || Number(formData.quantity) < 1) {
      setError('Order number, customer name, product, and quantity (>= 1) are required')
      return
    }
    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const res = await createCustomerOrder({
        orderNumber: formData.orderNumber.trim(),
        customerName: formData.customerName.trim(),
        items: [{ product: formData.product, quantity: Number(formData.quantity) }],
        notes: formData.notes.trim(),
      })
      setOrders((prev) => [res.data, ...prev])
      setSuccess(res.message || 'Customer order created')
      setFormData({ orderNumber: '', customerName: '', product: '', quantity: '', notes: '' })
    } catch (err) {
      setError(err.message || 'Failed to create order')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleFulfill(id) {
    setError('')
    try {
      const res = await fulfillCustomerOrder(id)
      setOrders((prev) => prev.map((o) => (o._id === id ? res.data : o)))
    } catch (err) {
      setError(err.message || 'Failed to fulfill order')
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Customer Orders</h1>
        <p className="page-subtitle">Create customer orders and fulfill stock.</p>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">New Customer Order</h2>
          </div>
          {error && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="orderNumber" className="form-label">Order # *</label>
                <input
                  id="orderNumber"
                  type="text"
                  className="input"
                  placeholder="e.g. CO-2026-001"
                  value={formData.orderNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, orderNumber: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="customerName" className="form-label">Customer *</label>
                <input
                  id="customerName"
                  type="text"
                  className="input"
                  value={formData.customerName}
                  onChange={(e) => setFormData((p) => ({ ...p, customerName: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="product" className="form-label">Product *</label>
                <select
                  id="product"
                  className="select"
                  value={formData.product}
                  onChange={(e) => setFormData((p) => ({ ...p, product: e.target.value }))}
                >
                  <option value="">Select product</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.sku}) — Avail: {p.quantity}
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
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Orders</h2>
            <span className="card-meta">{orders.length} total</span>
          </div>
          {isLoading && <p className="card-meta">Loading orders...</p>}
          {!isLoading && orders.length === 0 && (
            <p className="card-meta">No customer orders yet.</p>
          )}
          {!isLoading && orders.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td className="table-primary">{o.orderNumber}</td>
                      <td>{o.customerName}</td>
                      <td className="table-muted">
                        {(o.items || [])
                          .map((i) => `${i.product?.name || 'Item'} x${i.quantity}`)
                          .join(', ')}
                      </td>
                      <td>{o.status}</td>
                      <td>
                        {o.status === 'PENDING' ? (
                          <button
                            type="button"
                            className="card-link"
                            style={{ background: 'none', border: 'none' }}
                            onClick={() => handleFulfill(o._id)}
                          >
                            Fulfill
                          </button>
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

export default CustomerOrders
