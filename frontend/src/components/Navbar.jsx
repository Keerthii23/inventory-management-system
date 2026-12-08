function Navbar({ onMenuClick }) {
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
        <span className="navbar-badge">Workspace</span>
      </div>
    </header>
  )
}

export default Navbar
