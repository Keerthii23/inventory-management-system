import { useEffect, useState } from 'react'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  syncNotifications,
} from '../services/notificationService'

function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadNotifications() {
    setIsLoading(true)
    setError('')
    try {
      const res = await getNotifications()
      setNotifications(res.data || [])
      setUnreadCount(res.unreadCount || 0)
    } catch (err) {
      setError(err.message || 'Unable to load notifications')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    getNotifications()
      .then((res) => {
        if (cancelled) return
        setNotifications(res.data || [])
        setUnreadCount(res.unreadCount || 0)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load notifications')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSync() {
    setError('')
    try {
      await syncNotifications()
      await loadNotifications()
    } catch (err) {
      setError(err.message || 'Failed to sync alerts')
    }
  }

  async function handleMarkRead(id) {
    try {
      await markNotificationRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      )
      setUnreadCount((c) => Math.max(0, c - 1))
    } catch (err) {
      setError(err.message || 'Failed to update notification')
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadCount(0)
    } catch (err) {
      setError(err.message || 'Failed to update notifications')
    }
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Notifications ({unreadCount} unread)</h1>
          <p className="page-subtitle">
            Low-stock alerts and system inventory notifications.
          </p>
        </div>
        <div className="table-actions">
          <button type="button" className="btn btn-secondary" onClick={handleSync}>
            Check Low Stock
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
          >
            Mark All Read
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {isLoading && (
        <div className="card state-card">
          <p>Loading notifications...</p>
        </div>
      )}
      {!isLoading && notifications.length === 0 && (
        <div className="placeholder-card">
          <p>No notifications yet. Click &ldquo;Check Low Stock&rdquo; to scan inventory.</p>
        </div>
      )}
      {!isLoading && notifications.length > 0 && (
        <div className="card">
          <ul className="activity-list">
            {notifications.map((n) => (
              <li key={n._id} className="activity-item">
                <div className="card-header" style={{ marginBottom: '4px' }}>
                  <span className="activity-title">
                    {!n.isRead && '● '}
                    {n.title}
                  </span>
                  {!n.isRead && (
                    <button
                      type="button"
                      className="card-link"
                      style={{ background: 'none', border: 'none' }}
                      onClick={() => handleMarkRead(n._id)}
                    >
                      Mark read
                    </button>
                  )}
                </div>
                <div className="activity-detail">{n.message}</div>
                <div className="activity-date">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

export default Notifications
