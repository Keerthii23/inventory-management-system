import { useEffect, useState } from 'react'
import { getTransactions } from '../services/stockService'

function getTypeBadge(type) {
  if (type === 'IN') return { label: 'Stock In', className: 'status-success' }
  if (type === 'OUT') return { label: 'Stock Out', className: 'status-danger' }
  return { label: 'Adjustment', className: 'status-warning' }
}

function TransactionHistory() {
  const [transactions, setTransactions] = useState([])
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getTransactions(typeFilter, page, 15)
      .then((result) => {
        if (!cancelled) {
          setTransactions(result.data || [])
          if (result.pagination) setPagination(result.pagination)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load transaction history')
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [typeFilter, page])

  function handleFilterChange(event) {
    setIsLoading(true)
    setPage(1)
    setTypeFilter(event.target.value)
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Transaction History</h1>
          <p className="page-subtitle">
            Audit trail of all stock-in, stock-out, and adjustment movements.
          </p>
        </div>
        <div>
          <select
            aria-label="Filter by transaction type"
            className="select"
            value={typeFilter}
            onChange={handleFilterChange}
          >
            <option value="">All Types</option>
            <option value="IN">Stock In</option>
            <option value="OUT">Stock Out</option>
            <option value="ADJUSTMENT">Adjustment</option>
          </select>
        </div>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading transactions...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="card state-card">
          <p className="field-error">{error}</p>
        </div>
      )}

      {!isLoading && !error && transactions.length === 0 && (
        <div className="placeholder-card">
          <p>No inventory transactions found.</p>
        </div>
      )}

      {!isLoading && !error && transactions.length > 0 && (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>Stock (Prev → New)</th>
                  <th>Reference / Reason</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => {
                  const badge = getTypeBadge(tx.type)
                  const sign =
                    tx.type === 'IN'
                      ? '+'
                      : tx.type === 'OUT'
                        ? '-'
                        : tx.quantity >= 0
                          ? '+'
                          : ''
                  return (
                    <tr key={tx._id}>
                      <td className="table-muted">
                        {new Date(tx.createdAt).toLocaleString()}
                      </td>
                      <td className="table-primary">
                        {tx.product
                          ? `${tx.product.name} (${tx.product.sku})`
                          : 'Deleted Product'}
                      </td>
                      <td>
                        <span className={`status-badge ${badge.className}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td>
                        {sign}
                        {tx.quantity} {tx.product?.unit || 'pcs'}
                      </td>
                      <td className="table-muted">
                        {tx.previousQuantity} → {tx.newQuantity}
                      </td>
                      <td className="table-muted">
                        {tx.reason || tx.reference || tx.notes || '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="form-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-meta">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
            </span>
            <div className="table-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pagination.page <= 1}
                onClick={() => {
                  setIsLoading(true)
                  setPage((p) => Math.max(1, p - 1))
                }}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => {
                  setIsLoading(true)
                  setPage((p) => p + 1)
                }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default TransactionHistory
