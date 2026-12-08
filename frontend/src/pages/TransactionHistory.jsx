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
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getTransactions(typeFilter)
      .then((result) => {
        if (!cancelled) {
          setTransactions(result.data || [])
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
  }, [typeFilter])

  function handleFilterChange(event) {
    setIsLoading(true)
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
        </div>
      )}
    </section>
  )
}

export default TransactionHistory
