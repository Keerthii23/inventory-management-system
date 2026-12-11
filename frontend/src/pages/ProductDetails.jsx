import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getProductById } from '../services/productService'
import { formatCurrency } from '../utils/formatCurrency'

function ProductDetails() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getProductById(id)
      .then((res) => {
        if (!cancelled) setProduct(res.data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load product')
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
            {product ? product.name : 'Product Details'}
          </h1>
          <p className="page-subtitle">
            Complete inventory specification and stock metadata.
          </p>
        </div>
        <div className="table-actions">
          {product && (
            <Link to={`/products/edit/${product._id}`} className="btn btn-primary">
              Edit Product
            </Link>
          )}
          <Link to="/products" className="btn btn-secondary">
            Back to Products
          </Link>
        </div>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading product details...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="card state-card">
          <p className="field-error">{error}</p>
        </div>
      )}

      {!isLoading && !error && product && (
        <div className="dashboard-grid">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">General Information</h2>
            </div>
            {product.imageUrl && (
              <img
                src={product.imageUrl}
                alt={product.name}
                style={{
                  maxWidth: '140px',
                  maxHeight: '140px',
                  borderRadius: '8px',
                  objectFit: 'cover',
                  marginBottom: '16px',
                }}
              />
            )}
            <div className="overview-list">
              <div>
                <p className="stat-label">SKU</p>
                <p className="table-primary">{product.sku}</p>
              </div>
              <div>
                <p className="stat-label">Category</p>
                <p className="table-primary">{product.category}</p>
              </div>
              <div>
                <p className="stat-label">Supplier</p>
                <p className="table-primary">{product.supplier || '—'}</p>
              </div>
              <div>
                <p className="stat-label">Description</p>
                <p className="table-muted">{product.description || '—'}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Stock & Tracking</h2>
            </div>
            <div className="overview-list">
              <div>
                <p className="stat-label">Unit Price</p>
                <p className="table-primary">{formatCurrency(product.price)}</p>
              </div>
              <div>
                <p className="stat-label">Quantity On Hand</p>
                <p className="table-primary">
                  {product.quantity} {product.unit || 'pcs'} (Reserved:{' '}
                  {product.reservedQuantity || 0})
                </p>
              </div>
              <div>
                <p className="stat-label">Reorder Level</p>
                <p className="table-primary">{product.reorderLevel ?? 10}</p>
              </div>
              <div>
                <p className="stat-label">Barcode</p>
                <p className="table-primary">{product.barcode || '—'}</p>
              </div>
              <div>
                <p className="stat-label">Batch / Lot</p>
                <p className="table-primary">
                  {product.batchNumber || '—'} / {product.lotNumber || '—'}
                </p>
              </div>
              <div>
                <p className="stat-label">Expiry Date</p>
                <p className="table-primary">
                  {product.expiryDate
                    ? new Date(product.expiryDate).toLocaleDateString()
                    : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default ProductDetails
