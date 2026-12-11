import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <section className="placeholder-card">
      <h1 className="page-title" style={{ marginBottom: '8px' }}>
        404 – Page Not Found
      </h1>
      <p className="page-subtitle" style={{ marginBottom: '16px' }}>
        The page you requested does not exist.
      </p>
      <Link to="/" className="btn btn-primary">
        Go to Dashboard
      </Link>
    </section>
  )
}

export default NotFound
