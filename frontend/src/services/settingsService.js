import { API_BASE_URL } from '../config/api'
import { apiFetch, parseApiResponse } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'



export async function getSettings() {
  const response = await apiFetch(`${API_BASE_URL}/api/settings`)
  return parseApiResponse(response, 'Failed to fetch settings')
}

export async function updateSettings(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/settings`, {
    method: 'PUT',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to update settings')
}
