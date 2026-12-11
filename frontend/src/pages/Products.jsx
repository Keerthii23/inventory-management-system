import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getCategories } from '../services/categoryService'
import {
  bulkImportProducts,
  deleteProduct,
  getProducts,
} from '../services/productService'
import { getSuppliers } from '../services/supplierService'
import { getWarehouses } from '../services/warehouseService'
import { formatCurrency } from '../utils/formatCurrency'

function getStockStatus(quantity, reorderLevel) {
  if (quantity <= 0) {
    return { label: 'Out of Stock', className: 'status-danger' }
  }
  if (quantity <= reorderLevel) {
    return { label: 'Low Stock', className: 'status-warning' }
  }
  return { label: 'In Stock', className: 'status-success' }
}

const INITIAL_FILTERS = {
  search: '',
  category: '',
  supplierId: '',
  warehouseId: '',
  stockStatus: '',
  minPrice: '',
  maxPrice: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
  page: 1,
  limit: 10,
}

function Products() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [products, setProducts] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [categories, setCategories] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [importMessage, setImportMessage] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getCategories().catch(() => ({ data: [] })),
      getSuppliers().catch(() => ({ data: [] })),
      getWarehouses().catch(() => ({ data: [] })),
    ]).then(([catRes, supRes, whRes]) => {
      if (cancelled) return
      setCategories(catRes.data || [])
      setSuppliers(supRes.data || [])
      setWarehouses(whRes.data || [])
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getProducts(filters)
      .then((result) => {
        if (!cancelled) {
          setProducts(result.data || [])
          if (result.pagination) setPagination(result.pagination)
          setError('')
        }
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
  }, [filters])

  function handleFilterChange(event) {
    const { name, value } = event.target
    setIsLoading(true)
    setFilters((prev) => ({ ...prev, [name]: value, page: 1 }))
  }

  function handlePageChange(nextPage) {
    setIsLoading(true)
    setFilters((prev) => ({ ...prev, page: nextPage }))
  }

  function clearFilters() {
    setIsLoading(true)
    setFilters(INITIAL_FILTERS)
  }

  async function loadProducts() {
    setIsLoading(true)
    setError('')
    try {
      const result = await getProducts(filters)
      setProducts(result.data || [])
    } catch (err) {
      setError(err.message || 'Unable to load products')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    )
    if (!confirmed) return

    setActionError('')
    setDeletingId(product._id)
    try {
      await deleteProduct(product._id)
      setProducts((prev) => prev.filter((item) => item._id !== product._id))
    } catch (err) {
      setActionError(err.message || 'Failed to delete product')
    } finally {
      setDeletingId(null)
    }
  }

  async function handleCsvUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setActionError('')
    setImportMessage('')
    try {
      const text = await file.text()
      const lines = text.split(/\r?\n/).filter((l) => l.trim())
      if (lines.length < 2) {
        setActionError('CSV must include a header row and at least one product row')
        return
      }
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.trim())
        const obj = {}
        headers.forEach((h, idx) => {
          obj[h] = cols[idx] ?? ''
        })
        return {
          name: obj.name,
          sku: obj.sku,
          category: obj.category,
          price: Number(obj.price || 0),
          quantity: Number(obj.quantity || 0),
          reorderLevel: obj.reorderlevel ? Number(obj.reorderlevel) : 10,
          unit: obj.unit || 'pcs',
        }
      })
      const res = await bulkImportProducts(rows)
      setImportMessage(res.message || `Imported ${res.importedCount} products`)
      await loadProducts()
    } catch (err) {
      setActionError(err.message || 'CSV import failed')
    } finally {
      event.target.value = ''
    }
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Manage your product catalog and stock.</p>
        </div>
        <div className="table-actions">
          {isAdmin && (
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              Import CSV
              <input
                type="file"
                accept=".csv"
                onChange={handleCsvUpload}
                style={{ display: 'none' }}
              />
            </label>
          )}
          <Link to="/products/add" className="btn btn-primary">
            + Add Product
          </Link>
        </div>
      </div>

      {importMessage && (
        <div className="alert alert-success" role="status">
          {importMessage}
        </div>
      )}

      <div className="card" style={{ marginBottom: '16px' }}>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="search" className="form-label">
              Search
            </label>
            <input
              id="search"
              name="search"
              type="text"
              className="input"
              placeholder="Search by name, SKU, or description..."
              value={filters.search}
              onChange={handleFilterChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="category" className="form-label">
              Category
            </label>
            <select
              id="category"
              name="category"
              className="select"
              value={filters.category}
              onChange={handleFilterChange}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="supplierId" className="form-label">
              Supplier
            </label>
            <select
              id="supplierId"
              name="supplierId"
              className="select"
              value={filters.supplierId}
              onChange={handleFilterChange}
            >
              <option value="">All Suppliers</option>
              {suppliers.map((sup) => (
                <option key={sup._id} value={sup._id}>
                  {sup.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="warehouseId" className="form-label">
              Warehouse
            </label>
            <select
              id="warehouseId"
              name="warehouseId"
              className="select"
              value={filters.warehouseId}
              onChange={handleFilterChange}
            >
              <option value="">All Warehouses</option>
              {warehouses.map((wh) => (
                <option key={wh._id} value={wh._id}>
                  {wh.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="stockStatus" className="form-label">
              Stock Status
            </label>
            <select
              id="stockStatus"
              name="stockStatus"
              className="select"
              value={filters.stockStatus}
              onChange={handleFilterChange}
            >
              <option value="">All Statuses</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="minPrice" className="form-label">
              Min Price
            </label>
            <input
              id="minPrice"
              name="minPrice"
              type="number"
              min="0"
              step="0.01"
              className="input"
              placeholder="0.00"
              value={filters.minPrice}
              onChange={handleFilterChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="maxPrice" className="form-label">
              Max Price
            </label>
            <input
              id="maxPrice"
              name="maxPrice"
              type="number"
              min="0"
              step="0.01"
              className="input"
              placeholder="Any"
              value={filters.maxPrice}
              onChange={handleFilterChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="sortBy" className="form-label">
              Sort By
            </label>
            <select
              id="sortBy"
              name="sortBy"
              className="select"
              value={filters.sortBy}
              onChange={handleFilterChange}
            >
              <option value="createdAt">Date Added</option>
              <option value="name">Name</option>
              <option value="sku">SKU</option>
              <option value="price">Price</option>
              <option value="quantity">Quantity</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="sortOrder" className="form-label">
              Sort Order
            </label>
            <select
              id="sortOrder"
              name="sortOrder"
              className="select"
              value={filters.sortOrder}
              onChange={handleFilterChange}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>
        <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={clearFilters}
          >
            Clear Filters
          </button>
        </div>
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
          <p>No products match the current filters.</p>
        </div>
      )}

      {!isLoading && !error && products.length > 0 && (
        <div className="card">
          {actionError && (
            <div className="alert alert-danger" role="alert">
              {actionError}
            </div>
          )}
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Batch / Lot</th>
                  <th>Category</th>
                  <th>Supplier</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Expiry</th>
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
                      <td className="table-primary">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {product.imageUrl && (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '4px',
                                objectFit: 'cover',
                              }}
                            />
                          )}
                          <Link
                            to={`/products/${product._id}`}
                            className="card-link"
                          >
                            {product.name}
                          </Link>
                        </div>
                      </td>
                      <td className="table-muted">{product.sku}</td>
                      <td className="table-muted">
                        {product.batchNumber || product.lotNumber
                          ? `${product.batchNumber || '—'} / ${product.lotNumber || '—'}`
                          : '—'}
                      </td>
                      <td>{product.category}</td>
                      <td className="table-muted">
                        {product.supplier || '—'}
                      </td>
                      <td>{formatCurrency(product.price)}</td>
                      <td>
                        {product.quantity} {product.unit || 'pcs'}
                      </td>
                      <td className="table-muted">
                        {product.expiryDate
                          ? new Date(product.expiryDate).toLocaleDateString()
                          : '—'}
                      </td>
                      <td>
                        <span className={`status-badge ${status.className}`}>
                          {status.label}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link
                            to={`/products/edit/${product._id}`}
                            className="card-link"
                          >
                            Edit
                          </Link>
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn-link-danger"
                              onClick={() => handleDelete(product)}
                              disabled={deletingId === product._id}
                            >
                              {deletingId === product._id
                                ? 'Deleting...'
                                : 'Delete'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="form-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-meta">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
            </span>
            <div className="table-actions">
              <select
                aria-label="Items per page"
                className="select"
                style={{ width: 'auto' }}
                value={filters.limit}
                onChange={(e) => {
                  setIsLoading(true)
                  setFilters((prev) => ({
                    ...prev,
                    limit: Number(e.target.value),
                    page: 1,
                  }))
                }}
              >
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
              </select>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Products
