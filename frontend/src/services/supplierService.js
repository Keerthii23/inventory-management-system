import { apiFetch, parseApiResponse } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getSuppliers() {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers`)
  return parseApiResponse(response, 'Failed to fetch suppliers')
}

export async function getSupplierById(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers/${id}`)
  return parseApiResponse(response, 'Failed to fetch supplier')
}

export async function createSupplier(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to create supplier')
}

export async function updateSupplier(id, payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to update supplier')
}

export async function deleteSupplier(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/suppliers/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  return parseApiResponse(response, 'Failed to delete supplier')
}
