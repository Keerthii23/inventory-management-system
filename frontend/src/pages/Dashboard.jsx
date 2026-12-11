import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QUICK_LINKS } from '../data/dashboardData'
import { getDashboardSummary } from '../services/dashboardService'
import {
  getExpiringProducts,
  getLowStockProducts,
} from '../services/productService'
import { formatCurrency } from '../utils/formatCurrency'

const TONES = ['primary', 'info', 'success', 'warning']

function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [lowStockItems, setLowStockItems] = useState([])
  const [expiringItems, setExpiringItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getDashboardSummary(),
      getLowStockProducts(),
      getExpiringProducts(30).catch(() => ({ data: [] })),
    ])
      .then(([summaryRes, alertsRes, expiringRes]) => {
        if (cancelled) return
        setSummary(summaryRes.data)
        setLowStockItems(alertsRes.data || [])
        setExpiringItems(expiringRes.data || [])
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load dashboard data')
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const cards = [
    {
      id: 'products',
      title: 'Total Products',
      value: summary ? String(summary.totalProducts) : '—',
      description: 'Active SKUs in catalog',
      icon: '📦',
      tone: 'primary',
    },
    {
      id: 'categories',
      title: 'Total Categories',
      value: summary ? String(summary.totalCategories) : '—',
      description: 'Organized product groups',
      icon: '🗂️',
      tone: 'info',
    },
    {
      id: 'suppliers',
      title: 'Total Suppliers',
      value: summary ? String(summary.totalSuppliers) : '—',
      description: 'Verified vendor partners',
      icon: '🚚',
      tone: 'success',
    },
    {
      id: 'low-stock',
      title: 'Low Stock Items',
      value: summary ? String(summary.lowStockCount) : '—',
      description: 'Require reorder attention',
      icon: '⚠️',
      tone: 'warning',
    },
  ]

  const distribution = summary?.categoryDistribution || []
  const recentTx = summary?.recentTransactions || []

  return (
    <section className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Inventory Dashboard</h1>
          <p className="page-subtitle">
            Live overview of your inventory, stock alerts, and activity.
          </p>
        </div>
        <span className="dashboard-overview-badge">
          Value: {formatCurrency(summary?.totalInventoryValue || 0)}
        </span>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="stats-grid">
        {cards.map((card) => (
          <div key={card.id} className="card stat-card">
            <div className="stat-card-top">
              <span className="stat-label">{card.title}</span>
              <span
                className={`stat-icon stat-icon-${card.tone}`}
                aria-hidden="true"
              >
                {card.icon}
              </span>
            </div>
            <p className="stat-value">{isLoading ? '...' : card.value}</p>
            <p className="stat-desc">{card.description}</p>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Inventory Overview</h2>
            <span className="card-meta">By Category</span>
          </div>
          {distribution.length === 0 ? (
            <p className="card-meta">No category distribution data yet.</p>
          ) : (
            <div className="overview-list">
              {distribution.map((item, idx) => (
                <div key={item.category} className="overview-item">
                  <div className="overview-item-header">
                    <span className="overview-label">{item.category}</span>
                    <span className="overview-count">
                      {item.count} items ({item.percentage}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill progress-fill-${TONES[idx % TONES.length]}`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activity</h2>
            <Link to="/transactions" className="card-link">
              View all
            </Link>
          </div>
          {recentTx.length === 0 ? (
            <p className="card-meta">No recent stock transactions.</p>
          ) : (
            <ul className="activity-list">
              {recentTx.map((tx) => (
                <li key={tx._id} className="activity-item">
                  <div className="activity-title">
                    {tx.type} — {tx.product?.name || 'Product'}
                  </div>
                  <div className="activity-detail">
                    {tx.previousQuantity} → {tx.newQuantity}{' '}
                    {tx.product?.unit || 'pcs'}
                    {tx.reason ? ` (${tx.reason})` : ''}
                  </div>
                  <div className="activity-date">
                    {new Date(tx.createdAt).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="dashboard-bottom-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Low Stock Alerts</h2>
            <Link to="/products" className="card-link">
              View all
            </Link>
          </div>
          {isLoading && <p className="card-meta">Loading alerts...</p>}
          {!isLoading && lowStockItems.length === 0 && (
            <p className="card-meta">
              All products are above their reorder levels.
            </p>
          )}
          {!isLoading && lowStockItems.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Available</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockItems.map((item) => {
                    const isCritical = item.quantity <= 0
                    return (
                      <tr key={item._id}>
                        <td className="table-primary">{item.name}</td>
                        <td className="table-muted">{item.sku}</td>
                        <td>
                          {item.quantity} {item.unit || 'pcs'}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${
                              isCritical ? 'status-danger' : 'status-warning'
                            }`}
                          >
                            {isCritical ? 'Out of Stock' : 'Low Stock'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Quick Navigation</h2>
          </div>
          <div className="quick-links-grid">
            {QUICK_LINKS.map((link) => (
              <Link key={link.to} to={link.to} className="btn btn-secondary">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {expiringItems.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <h2 className="card-title">Expiring Soon (Next 30 Days)</h2>
            <span className="card-meta">{expiringItems.length} items</span>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Expiry Date</th>
                  <th>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {expiringItems.map((item) => (
                  <tr key={item._id}>
                    <td className="table-primary">
                      <Link to={`/products/${item._id}`} className="card-link">
                        {item.name}
                      </Link>
                    </td>
                    <td className="table-muted">{item.sku}</td>
                    <td>{new Date(item.expiryDate).toLocaleDateString()}</td>
                    <td>
                      {item.quantity} {item.unit || 'pcs'}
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

export default Dashboard
