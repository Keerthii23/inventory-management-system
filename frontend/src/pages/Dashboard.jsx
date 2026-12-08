import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  INVENTORY_DISTRIBUTION,
  QUICK_LINKS,
  RECENT_ACTIVITIES,
  SUMMARY_CARDS,
} from '../data/dashboardData'
import { getLowStockProducts } from '../services/productService'

function Dashboard() {
  const [lowStockItems, setLowStockItems] = useState([])
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(true)
  const [alertsError, setAlertsError] = useState('')

  useEffect(() => {
    let cancelled = false
    getLowStockProducts()
      .then((result) => {
        if (!cancelled) setLowStockItems(result.data || [])
      })
      .catch((err) => {
        if (!cancelled) {
          setAlertsError(err.message || 'Unable to load low-stock alerts')
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingAlerts(false)
      })
    return () => {
      cancelled = true
    }
  }, [])
  return (
    <section className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Inventory Dashboard</h1>
          <p className="page-subtitle">
            Welcome back. Here is a snapshot of your inventory status.
          </p>
        </div>
        <span className="dashboard-overview-badge">Overview • Sample Data</span>
      </div>

      <div className="stats-grid">
        {SUMMARY_CARDS.map((card) => (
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
            <p className="stat-value">{card.value}</p>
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
          <div className="overview-list">
            {INVENTORY_DISTRIBUTION.map((item) => (
              <div key={item.category} className="overview-item">
                <div className="overview-item-header">
                  <span className="overview-label">{item.category}</span>
                  <span className="overview-count">
                    {item.count} items ({item.percentage}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill progress-fill-${item.tone}`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activity</h2>
            <span className="card-meta">Latest Updates</span>
          </div>
          <ul className="activity-list">
            {RECENT_ACTIVITIES.map((activity) => (
              <li key={activity.id} className="activity-item">
                <div className="activity-title">{activity.action}</div>
                <div className="activity-detail">{activity.detail}</div>
                <div className="activity-date">{activity.date}</div>
              </li>
            ))}
          </ul>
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
          {isLoadingAlerts && <p className="card-meta">Loading alerts...</p>}
          {!isLoadingAlerts && alertsError && (
            <p className="field-error">{alertsError}</p>
          )}
          {!isLoadingAlerts && !alertsError && lowStockItems.length === 0 && (
            <p className="card-meta">
              All products are above their reorder levels.
            </p>
          )}
          {!isLoadingAlerts && !alertsError && lowStockItems.length > 0 && (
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
    </section>
  )
}

export default Dashboard
