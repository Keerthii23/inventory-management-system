import { useEffect, useState } from 'react'
import { getUsers, updateUserRole } from '../services/authService'

function Users() {
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getUsers()
      .then((res) => {
        if (!cancelled) setUsers(res.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load users')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleRoleChange(userId, nextRole) {
    setError('')
    try {
      const res = await updateUserRole(userId, nextRole)
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.data : u)))
    } catch (err) {
      setError(err.message || 'Failed to update user role')
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">User Management</h1>
        <p className="page-subtitle">Manage user accounts and role permissions.</p>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      {isLoading && (
        <div className="card state-card">
          <p>Loading users...</p>
        </div>
      )}
      {!isLoading && !error && users.length > 0 && (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="table-primary">{u.name}</td>
                    <td className="table-muted">{u.email}</td>
                    <td>
                      <select
                        aria-label={`Role for ${u.name}`}
                        className="select"
                        style={{ width: 'auto' }}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      >
                        <option value="staff">staff</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="table-muted">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

export default Users
