import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard' },
  { to: '/products', label: 'Products' },
  { to: '/stock-in', label: 'Stock In' },
  { to: '/stock-out', label: 'Stock Out' },
  { to: '/stock-adjustment', label: 'Stock Adjustment' },
  { to: '/stock-transfers', label: 'Stock Transfers' },
  { to: '/reservations', label: 'Reservations' },
  { to: '/returns', label: 'Returns' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/categories', label: 'Categories' },
  { to: '/suppliers', label: 'Suppliers' },
  { to: '/warehouses', label: 'Warehouses' },
  { to: '/purchase-orders', label: 'Purchase Orders' },
  { to: '/customer-orders', label: 'Customer Orders' },
  { to: '/goods-receiving', label: 'Goods Receiving' },
  { to: '/reports', label: 'Reports' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/audit-logs', label: 'Audit Logs' },
  { to: '/users', label: 'Users', adminOnly: true },
  { to: '/settings', label: 'Settings', adminOnly: true },
]

function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth()
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user?.role === 'admin'
  )

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Sidebar">
        <div className="sidebar-brand">
          <span>IMS Admin</span>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>
        <nav className="sidebar-nav">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
              onClick={onClose}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}

export default Sidebar
