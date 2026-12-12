import { parseApiResponse } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function loginUser(payload) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Login failed')
}

export async function registerUser(payload) {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Registration failed')
}

export async function getCurrentUser(token) {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return parseApiResponse(response, 'Session expired')
}

export async function getUsers() {
  const response = await fetch(`${API_BASE_URL}/api/auth/users`, {
    headers: getAuthHeaders(),
  })
  return parseApiResponse(response, 'Failed to fetch users')
}

export async function updateUserRole(id, role) {
  const response = await fetch(`${API_BASE_URL}/api/auth/users/${id}/role`, {
    method: 'PATCH',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ role }),
  })
  return parseApiResponse(response, 'Failed to update role')
}
