import { useEffect, useState } from 'react'
import { getProducts } from '../services/productService'
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  getPurchaseOrders,
  getReorderSuggestions,
  markPurchaseOrderOrdered,
  receivePurchaseOrder,
} from '../services/purchaseOrderService'
import { getSuppliers } from '../services/supplierService'

function getOrderBadge(status) {
  if (status === 'RECEIVED') return 'status-success'
  if (status === 'CANCELLED') return 'status-danger'
  return 'status-warning'
}

function PurchaseOrders() {
  const [orders, setOrders] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formData, setFormData] = useState({
    orderNumber: '',
    supplier: '',
    product: '',
    quantity: '',
    unitCost: '',
    expectedDate: '',
    notes: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getPurchaseOrders(),
      getSuppliers(),
      getProducts(),
      getReorderSuggestions().catch(() => ({ data: [] })),
    ])
      .then(([poRes, supRes, prodRes, sugRes]) => {
        if (cancelled) return
        setOrders(poRes.data || [])
        setSuppliers(supRes.data || [])
        setProducts(prodRes.data || [])
        setSuggestions(sugRes.data || [])
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err.message || 'Unable to load purchase orders')
        }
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
    if (formError) setFormError('')
    if (successMessage) setSuccessMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    if (!formData.orderNumber.trim()) {
      setFormError('Order number is required')
      return
    }
    if (!formData.supplier) {
      setFormError('Please select a supplier')
      return
    }
    if (!formData.product) {
      setFormError('Please select a product')
      return
    }
    const qty = Number(formData.quantity)
    if (!Number.isFinite(qty) || qty < 1) {
      setFormError('Quantity must be at least 1')
      return
    }
    const cost = Number(formData.unitCost)
    if (formData.unitCost === '' || !Number.isFinite(cost) || cost < 0) {
      setFormError('Unit cost must be 0 or greater')
      return
    }

    setFormError('')
    setSuccessMessage('')
    setIsSubmitting(true)
    try {
      const result = await createPurchaseOrder({
        orderNumber: formData.orderNumber.trim(),
        supplier: formData.supplier,
        items: [
          {
            product: formData.product,
            quantity: qty,
            unitCost: cost,
          },
        ],
        expectedDate: formData.expectedDate || null,
        notes: formData.notes.trim(),
      })

      setOrders((prev) => [result.data, ...prev])
      setSuccessMessage(result.message || 'Purchase order created')
      setFormData({
        orderNumber: '',
        supplier: '',
        product: '',
        quantity: '',
        unitCost: '',
        expectedDate: '',
        notes: '',
      })
    } catch (err) {
      setFormError(err.message || 'Failed to create purchase order')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleStatusFilter(event) {
    const nextStatus = event.target.value
    setStatusFilter(nextStatus)
    try {
      const res = await getPurchaseOrders(nextStatus)
      setOrders(res.data || [])
    } catch (err) {
      setActionError(err.message || 'Failed to filter purchase orders')
    }
  }

  async function handleMarkOrdered(orderId) {
    setActionError('')
    setBusyId(orderId)
    try {
      const result = await markPurchaseOrderOrdered(orderId)
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? result.data : o))
      )
    } catch (err) {
      setActionError(err.message || 'Failed to mark order as ordered')
    } finally {
      setBusyId(null)
    }
  }

  async function handleReceive(orderId) {
    setActionError('')
    setBusyId(orderId)
    try {
      const result = await receivePurchaseOrder(orderId)
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? result.data : o))
      )
    } catch (err) {
      setActionError(err.message || 'Failed to receive purchase order')
    } finally {
      setBusyId(null)
    }
  }

  async function handleCancel(orderId) {
    setActionError('')
    setBusyId(orderId)
    try {
      const result = await cancelPurchaseOrder(orderId)
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? result.data : o))
      )
    } catch (err) {
      setActionError(err.message || 'Failed to cancel purchase order')
    } finally {
      setBusyId(null)
    }
  }

  function applySuggestion(s) {
    setFormData((prev) => ({
      ...prev,
      orderNumber: prev.orderNumber || `PO-${Date.now().toString().slice(-6)}`,
      supplier: s.supplierId || prev.supplier,
      product: s._id,
      quantity: String(s.suggestedQuantity),
      unitCost: String(s.unitCost || 0),
    }))
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Purchase Orders</h1>
          <p className="page-subtitle">
            Create purchase orders and receive incoming stock.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary no-print"
          onClick={() => window.print()}
        >
          Print Orders
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="card no-print">
          <div className="card-header">
            <h2 className="card-title">Create Purchase Order</h2>
          </div>

          {formError && (
            <div className="alert alert-danger" role="alert">
              {formError}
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
                <label htmlFor="orderNumber" className="form-label">
                  Order Number *
                </label>
                <input
                  id="orderNumber"
                  name="orderNumber"
                  type="text"
                  className="input"
                  placeholder="e.g. PO-2026-001"
                  value={formData.orderNumber}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="supplier" className="form-label">
                  Supplier *
                </label>
                <select
                  id="supplier"
                  name="supplier"
                  className="select"
                  value={formData.supplier}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((sup) => (
                    <option key={sup._id} value={sup._id}>
                      {sup.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="product" className="form-label">
                  Product *
                </label>
                <select
                  id="product"
                  name="product"
                  className="select"
                  value={formData.product}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select product</option>
                  {products.map((prod) => (
                    <option key={prod._id} value={prod._id}>
                      {prod.name} ({prod.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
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

              <div className="form-group">
                <label htmlFor="unitCost" className="form-label">
                  Unit Cost *
                </label>
                <input
                  id="unitCost"
                  name="unitCost"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={formData.unitCost}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="expectedDate" className="form-label">
                  Expected Delivery Date
                </label>
                <input
                  id="expectedDate"
                  name="expectedDate"
                  type="date"
                  className="input"
                  value={formData.expectedDate}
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
                {isSubmitting ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Purchase Orders</h2>
            <select
              aria-label="Filter purchase orders by status"
              className="select"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={handleStatusFilter}
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="ORDERED">ORDERED</option>
              <option value="RECEIVED">RECEIVED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          {actionError && (
            <div className="alert alert-danger" role="alert">
              {actionError}
            </div>
          )}

          {isLoading && <p className="card-meta">Loading purchase orders...</p>}
          {!isLoading && loadError && (
            <p className="field-error">{loadError}</p>
          )}
          {!isLoading && !loadError && orders.length === 0 && (
            <p className="card-meta">No purchase orders found.</p>
          )}

          {!isLoading && !loadError && orders.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Supplier</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td className="table-primary">{order.orderNumber}</td>
                      <td>{order.supplier?.name || '—'}</td>
                      <td className="table-muted">
                        {order.items
                          ?.map(
                            (i) =>
                              `${i.product?.name || 'Product'} x${i.quantity}`
                          )
                          .join(', ')}
                      </td>
                      <td>
                        $
                        {Number(
                          order.totalCost ??
                            (order.items || []).reduce(
                              (s, i) => s + i.quantity * i.unitCost,
                              0
                            )
                        ).toFixed(2)}
                      </td>
                      <td>
                        <span
                          className={`status-badge ${getOrderBadge(order.status)}`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td>
                        {order.status === 'PENDING' ||
                        order.status === 'ORDERED' ? (
                          <div className="table-actions">
                            {order.status === 'PENDING' && (
                              <button
                                type="button"
                                className="card-link"
                                style={{ background: 'none', border: 'none' }}
                                disabled={busyId === order._id}
                                onClick={() => handleMarkOrdered(order._id)}
                              >
                                Mark Ordered
                              </button>
                            )}
                            <button
                              type="button"
                              className="card-link"
                              style={{ background: 'none', border: 'none' }}
                              disabled={busyId === order._id}
                              onClick={() => handleReceive(order._id)}
                            >
                              Receive
                            </button>
                            <button
                              type="button"
                              className="btn-link-danger"
                              disabled={busyId === order._id}
                              onClick={() => handleCancel(order._id)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <span className="table-muted">—</span>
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

      {suggestions.length > 0 && (
        <div className="card no-print" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <h2 className="card-title">Low-Stock Reorder Suggestions</h2>
            <span className="card-meta">{suggestions.length} items</span>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Current</th>
                  <th>Reorder Level</th>
                  <th>Suggested Qty</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {suggestions.map((s) => (
                  <tr key={s._id}>
                    <td className="table-primary">
                      {s.name} ({s.sku})
                    </td>
                    <td>{s.quantity}</td>
                    <td>{s.reorderLevel}</td>
                    <td>{s.suggestedQuantity}</td>
                    <td>
                      <button
                        type="button"
                        className="card-link"
                        style={{ background: 'none', border: 'none' }}
                        onClick={() => applySuggestion(s)}
                      >
                        Prepare PO
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

export default PurchaseOrders
