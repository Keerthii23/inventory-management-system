import { apiFetch, parseApiResponse } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getStockTransfers() {
  const response = await apiFetch(`${API_BASE_URL}/api/stock-transfers`)
  return parseApiResponse(response, 'Failed to fetch stock transfers')
}

export async function createStockTransfer(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/stock-transfers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to create stock transfer')
}
