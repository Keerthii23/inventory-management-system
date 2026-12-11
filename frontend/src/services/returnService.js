import { apiFetch } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getReturns() {
  const response = await apiFetch(`${API_BASE_URL}/api/returns`)
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to fetch returns')
  return data
}

export async function createReturn(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/returns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to record return')
  return data
}
