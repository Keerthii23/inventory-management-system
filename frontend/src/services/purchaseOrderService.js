import { apiFetch, parseApiResponse } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getPurchaseOrders(status = '') {
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  const response = await apiFetch(`${API_BASE_URL}/api/purchase-orders${query}`)
  return parseApiResponse(response, 'Failed to fetch purchase orders')
}

export async function createPurchaseOrder(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/purchase-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to create purchase order')
}

export async function markPurchaseOrderOrdered(id) {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/${id}/order`,
    { method: 'POST' }
  )
  return parseApiResponse(response, 'Failed to mark order as ordered')
}

export async function receivePurchaseOrder(id) {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/${id}/receive`,
    { method: 'POST' }
  )
  return parseApiResponse(response, 'Failed to receive purchase order')
}

export async function cancelPurchaseOrder(id) {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/${id}/cancel`,
    { method: 'POST' }
  )
  return parseApiResponse(response, 'Failed to cancel purchase order')
}

export async function getGoodsReceipts() {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/goods-receipts`
  )
  return parseApiResponse(response, 'Failed to fetch goods receipts')
}

export async function getReorderSuggestions() {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/reorder-suggestions`
  )
  return parseApiResponse(response, 'Failed to fetch reorder suggestions')
}

export async function createGoodsReceipt(orderId, payload) {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/${orderId}/goods-receipt`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  )
  return parseApiResponse(response, 'Failed to record goods receipt')
}
