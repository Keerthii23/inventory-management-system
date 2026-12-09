import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSupplierById } from '../services/supplierService'

function SupplierDetails() {
  const { id } = useParams()
  const [supplier, setSupplier] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getSupplierById(id)
      .then((result) => {
        if (!cancelled) setSupplier(result.data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load supplier')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const products = supplier?.products || []
  const purchaseOrders = supplier?.purchaseOrders || []

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">
            {supplier ? supplier.name : 'Supplier Details'}
          </h1>
          <p className="page-subtitle">
            Contact information, associated products, and purchase history.
          </p>
        </div>
        <Link to="/suppliers" className="btn btn-secondary">
          Back to Suppliers
        </Link>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading supplier details...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="card state-card">
          <p className="field-error">{error}</p>
        </div>
      )}

      {!isLoading && !error && supplier && (
        <>
          <div className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Contact Information</h2>
              </div>
              <div className="overview-list">
                <div>
                  <p className="stat-label">Contact Person</p>
                  <p className="table-primary">
                    {supplier.contactPerson || '—'}
                  </p>
                </div>
                <div>
                  <p className="stat-label">Email</p>
                  <p className="table-primary">{supplier.email || '—'}</p>
                </div>
                <div>
                  <p className="stat-label">Phone</p>
                  <p className="table-primary">{supplier.phone || '—'}</p>
                </div>
                <div>
                  <p className="stat-label">Address</p>
                  <p className="table-primary">{supplier.address || '—'}</p>
                </div>
                <div>
                  <p className="stat-label">Notes</p>
                  <p className="table-muted">{supplier.notes || '—'}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Associated Products</h2>
                <span className="card-meta">{products.length} products</span>
              </div>

              {products.length === 0 ? (
                <p className="card-meta">
                  No products associated with this supplier yet.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>SKU</th>
                        <th>Category</th>
                        <th>Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product._id}>
                          <td className="table-primary">{product.name}</td>
                          <td className="table-muted">{product.sku}</td>
                          <td>{product.category}</td>
                          <td>
                            {product.quantity} {product.unit || 'pcs'}
                          </td>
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
              <h2 className="card-title">Purchase History</h2>
              <span className="card-meta">{purchaseOrders.length} orders</span>
            </div>
            {purchaseOrders.length === 0 ? (
              <p className="card-meta">
                No purchase orders for this supplier yet.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchaseOrders.map((po) => {
                      const total = (po.items || []).reduce(
                        (sum, i) => sum + (i.quantity || 0) * (i.unitCost || 0),
                        0
                      )
                      return (
                        <tr key={po._id}>
                          <td className="table-primary">{po.orderNumber}</td>
                          <td className="table-muted">
                            {new Date(
                              po.orderDate || po.createdAt
                            ).toLocaleDateString()}
                          </td>
                          <td className="table-muted">
                            {(po.items || [])
                              .map(
                                (i) =>
                                  `${i.product?.name || 'Product'} x${i.quantity}`
                              )
                              .join(', ')}
                          </td>
                          <td>${total.toFixed(2)}</td>
                          <td>{po.status}</td>
                        </tr>
                      )
                    })}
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

export default SupplierDetails
