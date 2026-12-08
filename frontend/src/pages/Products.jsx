import { Link } from 'react-router-dom'

function Products() {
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
      <div className="placeholder-card">
        <p>Products listing module coming soon.</p>
      </div>
    </section>
  )
}

export default Products
