import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function loginUser(payload) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Login failed')
  return data
}

export async function registerUser(payload) {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Registration failed')
  return data
}

export async function getCurrentUser(token) {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await response.json()
  if (!response.ok) {
    const error = new Error(data.message || 'Session expired')
    error.status = response.status
    throw error
  }
  return data
}

export async function getUsers() {
  const response = await fetch(`${API_BASE_URL}/api/auth/users`, {
    headers: getAuthHeaders(),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to fetch users')
  return data
}

export async function updateUserRole(id, role) {
  const response = await fetch(`${API_BASE_URL}/api/auth/users/${id}/role`, {
    method: 'PATCH',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ role }),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to update role')
  return data
}
