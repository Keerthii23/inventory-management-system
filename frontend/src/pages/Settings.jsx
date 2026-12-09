import { useEffect, useState } from 'react'
import { getSettings, updateSettings } from '../services/settingsService'

function Settings() {
  const [formData, setFormData] = useState({
    companyName: 'Inventory Management System',
    currency: 'USD',
    defaultReorderLevel: '10',
    expiryAlertDays: '30',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    getSettings()
      .then((res) => {
        if (cancelled || !res.data) return
        setFormData({
          companyName: res.data.companyName || 'Inventory Management System',
          currency: res.data.currency || 'USD',
          defaultReorderLevel: String(res.data.defaultReorderLevel ?? 10),
          expiryAlertDays: String(res.data.expiryAlertDays ?? 30),
        })
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load settings')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    if (isSubmitting) return
    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const res = await updateSettings({
        companyName: formData.companyName.trim(),
        currency: formData.currency.trim().toUpperCase(),
        defaultReorderLevel: Number(formData.defaultReorderLevel),
        expiryAlertDays: Number(formData.expiryAlertDays),
      })
      setSuccess(res.message || 'Settings updated')
    } catch (err) {
      setError(err.message || 'Failed to update settings')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">System Settings</h1>
        <p className="page-subtitle">Configure global inventory defaults.</p>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading settings...</p>
        </div>
      )}

      {!isLoading && (
        <div className="card form-card">
          {error && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="companyName" className="form-label">Company Name</label>
                <input
                  id="companyName"
                  type="text"
                  className="input"
                  value={formData.companyName}
                  onChange={(e) => setFormData((p) => ({ ...p, companyName: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="currency" className="form-label">Currency</label>
                <input
                  id="currency"
                  type="text"
                  className="input"
                  value={formData.currency}
                  onChange={(e) => setFormData((p) => ({ ...p, currency: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="defaultReorderLevel" className="form-label">Default Reorder Level</label>
                <input
                  id="defaultReorderLevel"
                  type="number"
                  min="0"
                  className="input"
                  value={formData.defaultReorderLevel}
                  onChange={(e) => setFormData((p) => ({ ...p, defaultReorderLevel: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="expiryAlertDays" className="form-label">Expiry Alert Window (Days)</label>
                <input
                  id="expiryAlertDays"
                  type="number"
                  min="1"
                  className="input"
                  value={formData.expiryAlertDays}
                  onChange={(e) => setFormData((p) => ({ ...p, expiryAlertDays: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}

export default Settings
