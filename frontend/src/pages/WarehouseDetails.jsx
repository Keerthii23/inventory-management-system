import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getWarehouseInventory } from '../services/warehouseService'

function WarehouseDetails() {
  const { id } = useParams()
  const [warehouse, setWarehouse] = useState(null)
  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getWarehouseInventory(id)
      .then((res) => {
        if (cancelled) return
        setWarehouse(res.data?.warehouse || null)
        setProducts(res.data?.products || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load warehouse')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">
            {warehouse ? `${warehouse.name} (${warehouse.code})` : 'Warehouse Details'}
          </h1>
          <p className="page-subtitle">
            Warehouse profile and assigned inventory items.
          </p>
        </div>
        <Link to="/warehouses" className="btn btn-secondary">
          Back to Warehouses
        </Link>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading warehouse inventory...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="card state-card">
          <p className="field-error">{error}</p>
        </div>
      )}

      {!isLoading && !error && warehouse && (
        <div className="dashboard-grid">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Warehouse Info</h2>
            </div>
            <div className="overview-list">
              <div>
                <p className="stat-label">Code</p>
                <p className="table-primary">{warehouse.code}</p>
              </div>
              <div>
                <p className="stat-label">Location</p>
                <p className="table-primary">{warehouse.location || '—'}</p>
              </div>
              <div>
                <p className="stat-label">Manager</p>
                <p className="table-primary">{warehouse.manager || '—'}</p>
              </div>
              <div>
                <p className="stat-label">Capacity</p>
                <p className="table-primary">{warehouse.capacity ?? 0} units</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Assigned Products</h2>
              <span className="card-meta">{products.length} products</span>
            </div>
            {products.length === 0 ? (
              <p className="card-meta">No products assigned to this warehouse.</p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Quantity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p._id}>
                        <td className="table-primary">
                          <Link to={`/products/${p._id}`} className="card-link">
                            {p.name}
                          </Link>
                        </td>
                        <td className="table-muted">{p.sku}</td>
                        <td>
                          {p.quantity} {p.unit || 'pcs'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default WarehouseDetails
