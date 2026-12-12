import { apiFetch, parseApiResponse } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function stockIn(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/stock/in`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  return parseApiResponse(response, 'Failed to add stock')
}

export async function stockOut(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/stock/out`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  return parseApiResponse(response, 'Failed to remove stock')
}

export async function adjustStock(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/stock/adjust`, {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  })

  return parseApiResponse(response, 'Failed to adjust stock')
}

export async function getTransactions(type = '', page = 1, limit = 15) {
  const params = new URLSearchParams()
  if (type) params.set('type', type)
  if (page) params.set('page', page)
  if (limit) params.set('limit', limit)
  const query = params.toString() ? `?${params.toString()}` : ''
  const response = await apiFetch(`${API_BASE_URL}/api/stock/transactions${query}`)
  return parseApiResponse(response, 'Failed to fetch transactions')
}
