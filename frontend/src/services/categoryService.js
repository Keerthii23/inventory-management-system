import { API_BASE_URL } from '../config/api'
import { apiFetch, parseApiResponse } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'



export async function getCategories() {
  const response = await apiFetch(`${API_BASE_URL}/api/categories`)
  return parseApiResponse(response, 'Failed to fetch categories')
}

export async function createCategory(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to create category')
}

export async function updateCategory(id, payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to update category')
}

export async function deleteCategory(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/categories/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  return parseApiResponse(response, 'Failed to delete category')
}
