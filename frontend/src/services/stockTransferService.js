import { apiFetch } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getStockTransfers() {
  const response = await apiFetch(`${API_BASE_URL}/api/stock-transfers`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch stock transfers')
  }
  return data
}

export async function createStockTransfer(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/stock-transfers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to create stock transfer')
  }
  return data
}
