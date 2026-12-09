import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth()

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          ☰
        </button>
        <span className="navbar-title">Inventory Management System</span>
      </div>
      <div className="navbar-right">
        {user ? (
          <>
            <span className="navbar-badge">
              {user.name} ({user.role})
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={logout}
            >
              Logout
            </button>
          </>
        ) : (
          <Link to="/login" className="btn btn-primary">
            Sign In
          </Link>
        )}
      </div>
    </header>
  )
}

export default Navbar
