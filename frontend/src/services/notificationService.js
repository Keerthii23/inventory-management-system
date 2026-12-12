import { API_BASE_URL } from '../config/api'
import { apiFetch, parseApiResponse } from '../utils/apiFetch'


export async function getNotifications() {
  const response = await apiFetch(`${API_BASE_URL}/api/notifications`)
  return parseApiResponse(response, 'Failed to fetch notifications')
}

export async function syncNotifications() {
  const response = await apiFetch(`${API_BASE_URL}/api/notifications/sync`, {
    method: 'POST',
  })
  return parseApiResponse(response, 'Failed to sync notifications')
}

export async function markNotificationRead(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/notifications/${id}/read`, {
    method: 'PATCH',
  })
  return parseApiResponse(response, 'Failed to mark as read')
}

export async function markAllNotificationsRead() {
  const response = await apiFetch(`${API_BASE_URL}/api/notifications/read-all`, {
    method: 'PATCH',
  })
  return parseApiResponse(response, 'Failed to mark all as read')
}
