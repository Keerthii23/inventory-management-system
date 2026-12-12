import { apiFetch, parseApiResponse } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getWarehouses() {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses`)
  return parseApiResponse(response, 'Failed to fetch warehouses')
}

export async function getWarehouseInventory(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses/${id}/inventory`)
  return parseApiResponse(response, 'Failed to fetch warehouse inventory')
}

export async function createWarehouse(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to create warehouse')
}

export async function updateWarehouse(id, payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to update warehouse')
}

export async function deleteWarehouse(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  return parseApiResponse(response, 'Failed to delete warehouse')
}
