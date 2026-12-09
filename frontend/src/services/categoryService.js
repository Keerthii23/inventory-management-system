import { apiFetch } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getCategories() {
  const response = await apiFetch(`${API_BASE_URL}/api/categories`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch categories')
  }
  return data
}

export async function createCategory(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to create category')
  }
  return data
}

export async function updateCategory(id, payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to update category')
  }
  return data
}

export async function deleteCategory(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/categories/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to delete category')
  }
  return data
}
