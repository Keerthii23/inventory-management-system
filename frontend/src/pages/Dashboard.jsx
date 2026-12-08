const SUMMARY_CARDS = [
  { label: 'Total Products', value: '—' },
  { label: 'Categories', value: '—' },
  { label: 'Low Stock Items', value: '—' },
  { label: 'Suppliers', value: '—' },
]

function Dashboard() {
  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          Overview of your inventory management workspace.
        </p>
      </div>

      <div className="stats-grid">
        {SUMMARY_CARDS.map((card) => (
          <div key={card.label} className="card">
            <p className="stat-label">{card.label}</p>
            <p className="stat-value">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="placeholder-card">
        <p>
          Inventory metrics and recent activity will appear here once backend
          modules are connected.
        </p>
      </div>
    </section>
  )
}

export default Dashboard
