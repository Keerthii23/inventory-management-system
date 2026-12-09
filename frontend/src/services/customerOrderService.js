import { apiFetch } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getCustomerOrders() {
  const response = await apiFetch(`${API_BASE_URL}/api/customer-orders`)
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to fetch customer orders')
  return data
}

export async function createCustomerOrder(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/customer-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to create customer order')
  return data
}

export async function fulfillCustomerOrder(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/customer-orders/${id}/fulfill`, {
    method: 'POST',
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to fulfill order')
  return data
}
