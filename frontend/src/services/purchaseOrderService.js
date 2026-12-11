import { apiFetch } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getPurchaseOrders(status = '') {
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  const response = await apiFetch(`${API_BASE_URL}/api/purchase-orders${query}`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch purchase orders')
  }
  return data
}

export async function createPurchaseOrder(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/purchase-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to create purchase order')
  }
  return data
}

export async function markPurchaseOrderOrdered(id) {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/${id}/order`,
    { method: 'POST' }
  )
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to mark order as ordered')
  }
  return data
}

export async function receivePurchaseOrder(id) {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/${id}/receive`,
    { method: 'POST' }
  )
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to receive purchase order')
  }
  return data
}

export async function cancelPurchaseOrder(id) {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/${id}/cancel`,
    { method: 'POST' }
  )
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to cancel purchase order')
  }
  return data
}

export async function getGoodsReceipts() {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/goods-receipts`
  )
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch goods receipts')
  }
  return data
}

export async function getReorderSuggestions() {
  const response = await apiFetch(
    `${API_BASE_URL}/api/purchase-orders/reorder-suggestions`
  )
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch reorder suggestions')
  }
  return data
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
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to record goods receipt')
  }
  return data
}
