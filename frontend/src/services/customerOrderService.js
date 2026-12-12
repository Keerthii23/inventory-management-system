import { API_BASE_URL } from '../config/api'
import { apiFetch, parseApiResponse } from '../utils/apiFetch'


export async function getCustomerOrders() {
  const response = await apiFetch(`${API_BASE_URL}/api/customer-orders`)
  return parseApiResponse(response, 'Failed to fetch customer orders')
}

export async function createCustomerOrder(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/customer-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to create customer order')
}

export async function fulfillCustomerOrder(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/customer-orders/${id}/fulfill`, {
    method: 'POST',
  })
  return parseApiResponse(response, 'Failed to fulfill order')
}
