import { useEffect, useState } from 'react'
import { getAuditLogs } from '../services/auditService'

function AuditLogs() {
  const [logs, setLogs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getAuditLogs()
      .then((res) => {
        if (!cancelled) setLogs(res.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load audit logs')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <p className="page-subtitle">System-wide activity and change log.</p>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      {isLoading && (
        <div className="card state-card">
          <p>Loading audit logs...</p>
        </div>
      )}
      {!isLoading && !error && logs.length === 0 && (
        <div className="placeholder-card">
          <p>No audit log entries recorded yet.</p>
        </div>
      )}
      {!isLoading && !error && logs.length > 0 && (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="table-muted">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td>{log.actor}</td>
                    <td className="table-primary">{log.action}</td>
                    <td>{log.entityType}</td>
                    <td className="table-muted">{log.details || '—'}</td>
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

export default AuditLogs
