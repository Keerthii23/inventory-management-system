import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  createWarehouse,
  deleteWarehouse,
  getWarehouses,
  updateWarehouse,
} from '../services/warehouseService'

const INITIAL_FORM = {
  name: '',
  code: '',
  location: '',
  manager: '',
  capacity: '',
}

function Warehouses() {
  const [warehouses, setWarehouses] = useState([])
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [editingId, setEditingId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    getWarehouses()
      .then((res) => {
        if (!cancelled) setWarehouses(res.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load warehouses')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function handleChange(e) {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (error) setError('')
    if (success) setSuccess('')
  }

  function startEdit(w) {
    setEditingId(w._id)
    setFormData({
      name: w.name || '',
      code: w.code || '',
      location: w.location || '',
      manager: w.manager || '',
      capacity: w.capacity !== undefined ? String(w.capacity) : '',
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setFormData(INITIAL_FORM)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (isSubmitting) return
    if (!formData.name.trim() || !formData.code.trim()) {
      setError('Warehouse name and code are required')
      return
    }

    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        location: formData.location.trim(),
        manager: formData.manager.trim(),
        capacity: formData.capacity ? Number(formData.capacity) : 0,
      }

      if (editingId) {
        const res = await updateWarehouse(editingId, payload)
        setWarehouses((prev) =>
          prev.map((w) => (w._id === editingId ? res.data : w))
        )
        setSuccess(res.message || 'Warehouse updated')
        setEditingId(null)
      } else {
        const res = await createWarehouse(payload)
        setWarehouses((prev) => [...prev, res.data])
        setSuccess(res.message || 'Warehouse created')
      }
      setFormData(INITIAL_FORM)
    } catch (err) {
      setError(err.message || 'Failed to save warehouse')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(w) {
    if (!window.confirm(`Delete warehouse "${w.name}"?`)) return
    try {
      await deleteWarehouse(w._id)
      setWarehouses((prev) => prev.filter((item) => item._id !== w._id))
      if (editingId === w._id) cancelEdit()
    } catch (err) {
      setError(err.message || 'Failed to delete warehouse')
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Warehouses</h1>
        <p className="page-subtitle">Manage storage facilities and locations.</p>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              {editingId ? 'Edit Warehouse' : 'Add Warehouse'}
            </h2>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success" role="status">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="name" className="form-label">
                  Name *
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  className="input"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="code" className="form-label">
                  Code *
                </label>
                <input
                  id="code"
                  name="code"
                  type="text"
                  className="input"
                  placeholder="e.g. WH-MAIN"
                  value={formData.code}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="location" className="form-label">
                  Location
                </label>
                <input
                  id="location"
                  name="location"
                  type="text"
                  className="input"
                  value={formData.location}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="manager" className="form-label">
                  Manager
                </label>
                <input
                  id="manager"
                  name="manager"
                  type="text"
                  className="input"
                  value={formData.manager}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group form-group-full">
                <label htmlFor="capacity" className="form-label">
                  Capacity (units)
                </label>
                <input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min="0"
                  className="input"
                  value={formData.capacity}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-actions">
              {editingId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? 'Saving...'
                  : editingId
                    ? 'Update Warehouse'
                    : 'Add Warehouse'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">All Warehouses</h2>
            <span className="card-meta">{warehouses.length} total</span>
          </div>

          {isLoading && <p className="card-meta">Loading warehouses...</p>}
          {!isLoading && warehouses.length === 0 && (
            <p className="card-meta">No warehouses found.</p>
          )}
          {!isLoading && warehouses.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Products</th>
                    <th>Location</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {warehouses.map((w) => (
                    <tr key={w._id}>
                      <td className="table-muted">{w.code}</td>
                      <td className="table-primary">{w.name}</td>
                      <td>{w.productCount ?? 0}</td>
                      <td className="table-muted">{w.location || '—'}</td>
                      <td>
                        <div className="table-actions">
                          <Link
                            to={`/warehouses/${w._id}`}
                            className="card-link"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            className="card-link"
                            style={{ background: 'none', border: 'none' }}
                            onClick={() => startEdit(w)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-link-danger"
                            onClick={() => handleDelete(w)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default Warehouses
