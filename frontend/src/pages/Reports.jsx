import { useEffect, useState } from 'react'
import {
  downloadInventoryCsv,
  getInventoryAnalytics,
  getInventoryValuationReport,
  getStockMovementReport,
  getSupplierPerformanceReport,
} from '../services/reportService'
import { formatCurrency } from '../utils/formatCurrency'

function Reports() {
  const [analytics, setAnalytics] = useState(null)
  const [movement, setMovement] = useState(null)
  const [valuation, setValuation] = useState(null)
  const [supplierPerf, setSupplierPerf] = useState([])
  const [movementFilters, setMovementFilters] = useState({
    startDate: '',
    endDate: '',
    type: '',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getInventoryAnalytics(),
      getStockMovementReport(),
      getInventoryValuationReport(),
      getSupplierPerformanceReport(),
    ])
      .then(([analyticsRes, movementRes, valuationRes, perfRes]) => {
        if (cancelled) return
        setAnalytics(analyticsRes.data)
        setMovement(movementRes.data)
        setValuation(valuationRes.data)
        setSupplierPerf(perfRes.data || [])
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

  async function handleMovementFilter(event) {
    const { name, value } = event.target
    const nextFilters = { ...movementFilters, [name]: value }
    setMovementFilters(nextFilters)
    try {
      const res = await getStockMovementReport(nextFilters)
      setMovement(res.data)
    } catch (err) {
      setError(err.message || 'Unable to filter stock movement')
    }
  }

  async function handleExportCsv() {
    if (isExporting) return
    setIsExporting(true)
    setError('')
    try {
      const csv = await downloadInventoryCsv()
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'inventory-report.csv'
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message || 'Failed to export CSV')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Inventory Analytics & Reports</h1>
          <p className="page-subtitle">
            Stock health, category breakdown, and inventory value insights.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleExportCsv}
          disabled={isExporting}
        >
          {isExporting ? 'Exporting...' : 'Export CSV'}
        </button>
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
                {formatCurrency(analytics.totalValue || 0)}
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

          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header">
              <h2 className="card-title">Stock Movement Report</h2>
              <span className="card-meta">
                In: {movement?.summary?.totalIn || 0} • Out:{' '}
                {movement?.summary?.totalOut || 0} • Adjustments:{' '}
                {movement?.summary?.totalAdjustments || 0}
              </span>
            </div>

            <div className="form-grid" style={{ marginBottom: '16px' }}>
              <div className="form-group">
                <label htmlFor="startDate" className="form-label">
                  Start Date
                </label>
                <input
                  id="startDate"
                  name="startDate"
                  type="date"
                  className="input"
                  value={movementFilters.startDate}
                  onChange={handleMovementFilter}
                />
              </div>
              <div className="form-group">
                <label htmlFor="endDate" className="form-label">
                  End Date
                </label>
                <input
                  id="endDate"
                  name="endDate"
                  type="date"
                  className="input"
                  value={movementFilters.endDate}
                  onChange={handleMovementFilter}
                />
              </div>
              <div className="form-group">
                <label htmlFor="type" className="form-label">
                  Movement Type
                </label>
                <select
                  id="type"
                  name="type"
                  className="select"
                  value={movementFilters.type}
                  onChange={handleMovementFilter}
                >
                  <option value="">All Types</option>
                  <option value="IN">Stock In</option>
                  <option value="OUT">Stock Out</option>
                  <option value="ADJUSTMENT">Adjustment</option>
                </select>
              </div>
            </div>

            {!movement?.transactions?.length ? (
              <p className="card-meta">
                No stock movements match the selected filters.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Product</th>
                      <th>Type</th>
                      <th>Quantity</th>
                      <th>Prev → New</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movement.transactions.map((tx) => (
                      <tr key={tx._id}>
                        <td className="table-muted">
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                        <td className="table-primary">
                          {tx.product?.name || 'Deleted Product'}
                        </td>
                        <td>{tx.type}</td>
                        <td>{tx.quantity}</td>
                        <td className="table-muted">
                          {tx.previousQuantity} → {tx.newQuantity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header">
              <h2 className="card-title">Inventory Valuation Report</h2>
              <span className="card-meta">
                Total Valuation: $
                {Number(valuation?.totalValuation || 0).toFixed(2)} • Avg Unit:
                ${Number(valuation?.averageUnitValue || 0).toFixed(2)}
              </span>
            </div>

            {!valuation?.items?.length ? (
              <p className="card-meta">No valuation data available.</p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Category</th>
                      <th>Quantity</th>
                      <th>Unit Price</th>
                      <th>Total Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {valuation.items.map((item) => (
                      <tr key={item._id}>
                        <td className="table-primary">{item.name}</td>
                        <td className="table-muted">{item.sku}</td>
                        <td>{item.category}</td>
                        <td>
                          {item.quantity} {item.unit}
                        </td>
                        <td>${Number(item.unitPrice).toFixed(2)}</td>
                        <td className="table-primary">
                          ${Number(item.totalValue).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header">
              <h2 className="card-title">Supplier Performance</h2>
            </div>
            {supplierPerf.length === 0 ? (
              <p className="card-meta">No supplier order history yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Supplier</th>
                      <th>Total Orders</th>
                      <th>Received</th>
                      <th>Cancelled</th>
                      <th>Fulfillment</th>
                      <th>Total Spend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplierPerf.map((s) => (
                      <tr key={s.supplierId}>
                        <td className="table-primary">{s.supplierName}</td>
                        <td>{s.totalOrders}</td>
                        <td>{s.receivedOrders}</td>
                        <td>{s.cancelledOrders}</td>
                        <td>{s.fulfillmentRate}%</td>
                        <td>${Number(s.totalSpend).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default Reports
