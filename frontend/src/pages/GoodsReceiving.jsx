import { useEffect, useState } from 'react'
import {
  createGoodsReceipt,
  getGoodsReceipts,
  getPurchaseOrders,
} from '../services/purchaseOrderService'

function GoodsReceiving() {
  const [openOrders, setOpenOrders] = useState([])
  const [receipts, setReceipts] = useState([])
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [receivedBy, setReceivedBy] = useState('')
  const [notes, setNotes] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getPurchaseOrders(), getGoodsReceipts()])
      .then(([poRes, recRes]) => {
        if (cancelled) return
        const receivable = (poRes.data || []).filter(
          (o) =>
            o.status === 'PENDING' ||
            o.status === 'ORDERED' ||
            o.status === 'PARTIAL'
        )
        setOpenOrders(receivable)
        setReceipts(recRes.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load receiving data')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    if (!selectedOrderId) {
      setError('Please select a purchase order to receive')
      return
    }

    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const res = await createGoodsReceipt(selectedOrderId, {
        receivedBy: receivedBy.trim() || 'Warehouse Staff',
        notes: notes.trim(),
      })
      setOpenOrders((prev) => prev.filter((o) => o._id !== selectedOrderId))
      setReceipts((prev) => [res.data, ...prev])
      setSelectedOrderId('')
      setReceivedBy('')
      setNotes('')
      setSuccess(res.message || 'Goods receipt recorded')
    } catch (err) {
      setError(err.message || 'Failed to record goods receipt')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Goods Receiving</h1>
        <p className="page-subtitle">
          Inspect and receive incoming shipments from purchase orders.
        </p>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Record Goods Receipt</h2>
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
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label htmlFor="orderId" className="form-label">
                Purchase Order *
              </label>
              <select
                id="orderId"
                className="select"
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                required
              >
                <option value="">Select open purchase order</option>
                {openOrders.map((order) => (
                  <option key={order._id} value={order._id}>
                    {order.orderNumber} — {order.supplier?.name || 'Supplier'} (
                    {order.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label htmlFor="receivedBy" className="form-label">
                Received By
              </label>
              <input
                id="receivedBy"
                type="text"
                className="input"
                placeholder="e.g. Warehouse Staff"
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="notes" className="form-label">
                Inspection Notes
              </label>
              <textarea
                id="notes"
                rows="3"
                className="textarea"
                placeholder="Condition, discrepancies, or remarks..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Recording...' : 'Confirm Goods Receipt'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Goods Receipts</h2>
            <span className="card-meta">{receipts.length} total</span>
          </div>

          {isLoading && <p className="card-meta">Loading receipts...</p>}
          {!isLoading && receipts.length === 0 && (
            <p className="card-meta">No goods receipts recorded yet.</p>
          )}
          {!isLoading && receipts.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Received By</th>
                    <th>Date</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((rec) => (
                    <tr key={rec._id}>
                      <td className="table-primary">{rec.orderNumber}</td>
                      <td>{rec.receivedBy}</td>
                      <td className="table-muted">
                        {new Date(rec.createdAt).toLocaleString()}
                      </td>
                      <td className="table-muted">{rec.notes || '—'}</td>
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

export default GoodsReceiving
