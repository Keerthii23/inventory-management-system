import { apiFetch } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getNotifications() {
  const response = await apiFetch(`${API_BASE_URL}/api/notifications`)
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to fetch notifications')
  return data
}

export async function syncNotifications() {
  const response = await apiFetch(`${API_BASE_URL}/api/notifications/sync`, {
    method: 'POST',
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to sync notifications')
  return data
}

export async function markNotificationRead(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/notifications/${id}/read`, {
    method: 'PATCH',
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to mark as read')
  return data
}

export async function markAllNotificationsRead() {
  const response = await apiFetch(`${API_BASE_URL}/api/notifications/read-all`, {
    method: 'PATCH',
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to mark all as read')
  return data
}
