import { apiFetch, parseApiResponse } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getReturns() {
  const response = await apiFetch(`${API_BASE_URL}/api/returns`)
  return parseApiResponse(response, 'Failed to fetch returns')
}

export async function createReturn(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/returns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to record return')
}
