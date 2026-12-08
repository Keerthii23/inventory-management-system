import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProducts } from '../services/productService'

function getStockStatus(quantity, reorderLevel) {
  if (quantity <= 0) {
    return { label: 'Out of Stock', className: 'status-danger' }
  }
  if (quantity <= reorderLevel) {
    return { label: 'Low Stock', className: 'status-warning' }
  }
  return { label: 'In Stock', className: 'status-success' }
}

function Products() {
  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadProducts() {
    setIsLoading(true)
    setError('')
    try {
      const result = await getProducts()
      setProducts(result.data || [])
    } catch (err) {
      setError(err.message || 'Unable to load products')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    getProducts()
      .then((result) => {
        if (!cancelled) setProducts(result.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load products')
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
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Manage your product catalog and stock.</p>
        </div>
        <Link to="/products/add" className="btn btn-primary">
          + Add Product
        </Link>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading products...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="card state-card">
          <p className="field-error">{error}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadProducts}
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !error && products.length === 0 && (
        <div className="placeholder-card">
          <p>No products found. Add your first product to get started.</p>
          <div style={{ marginTop: '16px' }}>
            <Link to="/products/add" className="btn btn-primary">
              + Add Product
            </Link>
          </div>
        </div>
      )}

      {!isLoading && !error && products.length > 0 && (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Supplier</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const status = getStockStatus(
                    product.quantity,
                    product.reorderLevel ?? 10
                  )
                  return (
                    <tr key={product._id}>
                      <td className="table-primary">{product.name}</td>
                      <td className="table-muted">{product.sku}</td>
                      <td>{product.category}</td>
                      <td className="table-muted">
                        {product.supplier || '—'}
                      </td>
                      <td>${Number(product.price).toFixed(2)}</td>
                      <td>
                        {product.quantity} {product.unit || 'pcs'}
                      </td>
                      <td>
                        <span className={`status-badge ${status.className}`}>
                          {status.label}
                        </span>
                      </td>
                      <td>
                        <Link
                          to={`/products/edit/${product._id}`}
                          className="card-link"
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

export default Products
