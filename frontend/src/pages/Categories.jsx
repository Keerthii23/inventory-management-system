import { useEffect, useState } from 'react'
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../services/categoryService'

function Categories() {
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formData, setFormData] = useState({ name: '', description: '' })
  const [editingId, setEditingId] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let cancelled = false
    getCategories()
      .then((result) => {
        if (!cancelled) setCategories(result.data || [])
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || 'Unable to load categories')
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

  function startEdit(category) {
    setEditingId(category._id)
    setFormData({
      name: category.name || '',
      description: category.description || '',
    })
    setFormError('')
    setSuccessMessage('')
  }

  function cancelEdit() {
    setEditingId(null)
    setFormData({ name: '', description: '' })
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    const trimmedName = formData.name.trim()
    if (!trimmedName) {
      setFormError('Category name is required')
      return
    }

    setFormError('')
    setSuccessMessage('')
    setIsSubmitting(true)

    try {
      const payload = {
        name: trimmedName,
        description: formData.description.trim(),
      }

      if (editingId) {
        const result = await updateCategory(editingId, payload)
        setCategories((prev) =>
          prev.map((c) => (c._id === editingId ? result.data : c))
        )
        setSuccessMessage(result.message || 'Category updated successfully')
        setEditingId(null)
      } else {
        const result = await createCategory(payload)
        setCategories((prev) =>
          [...prev, result.data].sort((a, b) => a.name.localeCompare(b.name))
        )
        setSuccessMessage(result.message || 'Category created successfully')
      }
      setFormData({ name: '', description: '' })
    } catch (err) {
      setFormError(err.message || 'Failed to save category')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(category) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    )
    if (!confirmed) return

    setActionError('')
    setDeletingId(category._id)
    try {
      await deleteCategory(category._id)
      setCategories((prev) => prev.filter((c) => c._id !== category._id))
      if (editingId === category._id) cancelEdit()
    } catch (err) {
      setActionError(err.message || 'Failed to delete category')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <p className="page-subtitle">Organize inventory by category.</p>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              {editingId ? 'Edit Category' : 'Add Category'}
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
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label htmlFor="name" className="form-label">
                Category Name *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                className="input"
                placeholder="e.g. Electronics"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description" className="form-label">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows="3"
                className="textarea"
                placeholder="Optional category description..."
                value={formData.description}
                onChange={handleChange}
              />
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
                    ? 'Update Category'
                    : 'Add Category'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">All Categories</h2>
            <span className="card-meta">{categories.length} total</span>
          </div>

          {actionError && (
            <div className="alert alert-danger" role="alert">
              {actionError}
            </div>
          )}

          {isLoading && <p className="card-meta">Loading categories...</p>}
          {!isLoading && loadError && (
            <p className="field-error">{loadError}</p>
          )}
          {!isLoading && !loadError && categories.length === 0 && (
            <p className="card-meta">No categories found. Add one to begin.</p>
          )}

          {!isLoading && !loadError && categories.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Products</th>
                    <th>Description</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category._id}>
                      <td className="table-primary">{category.name}</td>
                      <td>{category.productCount ?? 0}</td>
                      <td className="table-muted">
                        {category.description || '—'}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="card-link"
                            style={{ background: 'none', border: 'none' }}
                            onClick={() => startEdit(category)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-link-danger"
                            onClick={() => handleDelete(category)}
                            disabled={deletingId === category._id}
                          >
                            {deletingId === category._id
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

export default Categories
