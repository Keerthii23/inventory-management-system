import { apiFetch } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getWarehouses() {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch warehouses')
  }
  return data
}

export async function getWarehouseInventory(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses/${id}/inventory`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch warehouse inventory')
  }
  return data
}

export async function createWarehouse(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to create warehouse')
  }
  return data
}

export async function updateWarehouse(id, payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to update warehouse')
  }
  return data
}

export async function deleteWarehouse(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/warehouses/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to delete warehouse')
  }
  return data
}
