import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function ProtectedRoute({ children, requiredRole }) {
  const { user, token } = useAuth()

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole && user.role !== requiredRole) {
    return (
      <section className="card">
        <h1 className="page-title">Access Denied</h1>
        <p className="page-subtitle">
          You do not have permission to view this page.
        </p>
      </section>
    )
  }

  return children
}

export default ProtectedRoute
