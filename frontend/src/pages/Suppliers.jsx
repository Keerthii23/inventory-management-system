import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  createSupplier,
  deleteSupplier,
  getSuppliers,
  updateSupplier,
} from '../services/supplierService'

const INITIAL_FORM = {
  name: '',
  contactPerson: '',
  email: '',
  phone: '',
  address: '',
  notes: '',
}

function Suppliers() {
  const [suppliers, setSuppliers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [editingId, setEditingId] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let cancelled = false
    getSuppliers()
      .then((result) => {
        if (!cancelled) setSuppliers(result.data || [])
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || 'Unable to load suppliers')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (formError) setFormError('')
    if (successMessage) setSuccessMessage('')
  }

  function startEdit(supplier) {
    setEditingId(supplier._id)
    setFormData({
      name: supplier.name || '',
      contactPerson: supplier.contactPerson || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      notes: supplier.notes || '',
    })
    setFormError('')
    setSuccessMessage('')
  }

  function cancelEdit() {
    setEditingId(null)
    setFormData(INITIAL_FORM)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    const trimmedName = formData.name.trim()
    if (!trimmedName) {
      setFormError('Supplier name is required')
      return
    }

    const trimmedEmail = formData.email.trim()
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please provide a valid email address')
      return
    }

    setFormError('')
    setSuccessMessage('')
    setIsSubmitting(true)

    try {
      const payload = {
        name: trimmedName,
        contactPerson: formData.contactPerson.trim(),
        email: trimmedEmail,
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        notes: formData.notes.trim(),
      }

      if (editingId) {
        const result = await updateSupplier(editingId, payload)
        setSuppliers((prev) =>
          prev.map((s) => (s._id === editingId ? result.data : s))
        )
        setSuccessMessage(result.message || 'Supplier updated successfully')
        setEditingId(null)
      } else {
        const result = await createSupplier(payload)
        setSuppliers((prev) =>
          [...prev, result.data].sort((a, b) => a.name.localeCompare(b.name))
        )
        setSuccessMessage(result.message || 'Supplier created successfully')
      }
      setFormData(INITIAL_FORM)
    } catch (err) {
      setFormError(err.message || 'Failed to save supplier')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(supplier) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${supplier.name}"?`
    )
    if (!confirmed) return

    setActionError('')
    setDeletingId(supplier._id)
    try {
      await deleteSupplier(supplier._id)
      setSuppliers((prev) => prev.filter((s) => s._id !== supplier._id))
      if (editingId === supplier._id) cancelEdit()
    } catch (err) {
      setActionError(err.message || 'Failed to delete supplier')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Suppliers</h1>
        <p className="page-subtitle">Track vendors and supply contacts.</p>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              {editingId ? 'Edit Supplier' : 'Add Supplier'}
            </h2>
          </div>

          {formError && (
            <div className="alert alert-danger" role="alert">
              {formError}
            </div>
          )}
          {successMessage && (
            <div className="alert alert-success" role="status">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="name" className="form-label">
                  Supplier Name *
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  className="input"
                  placeholder="e.g. Apex Logistics"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="contactPerson" className="form-label">
                  Contact Person
                </label>
                <input
                  id="contactPerson"
                  name="contactPerson"
                  type="text"
                  className="input"
                  placeholder="e.g. Jane Doe"
                  value={formData.contactPerson}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="email" className="form-label">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="input"
                  placeholder="vendor@example.com"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone" className="form-label">
                  Phone
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="text"
                  className="input"
                  placeholder="+1 555-0100"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="address" className="form-label">
                  Address
                </label>
                <input
                  id="address"
                  name="address"
                  type="text"
                  className="input"
                  placeholder="Street, City, Country"
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="notes" className="form-label">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="2"
                  className="textarea"
                  placeholder="Optional supplier notes..."
                  value={formData.notes}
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
                    ? 'Update Supplier'
                    : 'Add Supplier'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">All Suppliers</h2>
            <span className="card-meta">{suppliers.length} total</span>
          </div>

          {actionError && (
            <div className="alert alert-danger" role="alert">
              {actionError}
            </div>
          )}

          {isLoading && <p className="card-meta">Loading suppliers...</p>}
          {!isLoading && loadError && (
            <p className="field-error">{loadError}</p>
          )}
          {!isLoading && !loadError && suppliers.length === 0 && (
            <p className="card-meta">No suppliers found. Add one to begin.</p>
          )}

          {!isLoading && !loadError && suppliers.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Products</th>
                    <th>Contact</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((supplier) => (
                    <tr key={supplier._id}>
                      <td className="table-primary">{supplier.name}</td>
                      <td>{supplier.productCount ?? 0}</td>
                      <td className="table-muted">
                        {supplier.contactPerson || '—'}
                      </td>
                      <td className="table-muted">{supplier.email || '—'}</td>
                      <td className="table-muted">{supplier.phone || '—'}</td>
                      <td>
                        <div className="table-actions">
                          <Link
                            to={`/suppliers/${supplier._id}`}
                            className="card-link"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            className="card-link"
                            style={{ background: 'none', border: 'none' }}
                            onClick={() => startEdit(supplier)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-link-danger"
                            onClick={() => handleDelete(supplier)}
                            disabled={deletingId === supplier._id}
                          >
                            {deletingId === supplier._id
                              ? 'Deleting...'
                              : 'Delete'}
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

export default Suppliers
