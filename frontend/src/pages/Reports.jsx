import { useEffect, useState } from 'react'
import { getInventoryAnalytics } from '../services/reportService'

function Reports() {
  const [analytics, setAnalytics] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getInventoryAnalytics()
      .then((res) => {
        if (!cancelled) setAnalytics(res.data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load reports')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Inventory Analytics & Reports</h1>
        <p className="page-subtitle">
          Stock health, category breakdown, and inventory value insights.
        </p>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading analytics...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="card state-card">
          <p className="field-error">{error}</p>
        </div>
      )}

      {!isLoading && !error && analytics && (
        <>
          <div className="stats-grid">
            <div className="card">
              <p className="stat-label">Total Products</p>
              <p className="stat-value">{analytics.totalProducts}</p>
            </div>
            <div className="card">
              <p className="stat-label">Total Units</p>
              <p className="stat-value">{analytics.totalUnits}</p>
            </div>
            <div className="card">
              <p className="stat-label">Inventory Value</p>
              <p className="stat-value">
                ${Number(analytics.totalValue || 0).toFixed(2)}
              </p>
            </div>
            <div className="card">
              <p className="stat-label">Low / Out of Stock</p>
              <p className="stat-value">
                {(analytics.stockHealth?.lowStockCount || 0) +
                  (analytics.stockHealth?.outOfStockCount || 0)}
              </p>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Category Breakdown</h2>
              </div>
              {analytics.categoryBreakdown?.length === 0 ? (
                <p className="card-meta">No category data available.</p>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Products</th>
                        <th>Units</th>
                        <th>Total Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.categoryBreakdown.map((cat) => (
                        <tr key={cat.category}>
                          <td className="table-primary">{cat.category}</td>
                          <td>{cat.count}</td>
                          <td>{cat.totalUnits}</td>
                          <td>${Number(cat.totalValue).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Top Products by Value</h2>
              </div>
              {analytics.topProductsByValue?.length === 0 ? (
                <p className="card-meta">No product data available.</p>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Qty</th>
                        <th>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.topProductsByValue.map((prod) => (
                        <tr key={prod._id}>
                          <td className="table-primary">{prod.name}</td>
                          <td className="table-muted">{prod.sku}</td>
                          <td>{prod.quantity}</td>
                          <td>${Number(prod.totalValue).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}

export default Reports
