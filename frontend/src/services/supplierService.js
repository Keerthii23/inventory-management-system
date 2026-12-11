import { apiFetch } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getSuppliers() {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch suppliers')
  }
  return data
}

export async function getSupplierById(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers/${id}`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch supplier')
  }
  return data
}

export async function createSupplier(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to create supplier')
  }
  return data
}

export async function updateSupplier(id, payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to update supplier')
  }
  return data
}

export async function deleteSupplier(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to delete supplier')
  }
  return data
}
