import { apiFetch } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getInventoryAnalytics() {
  const response = await apiFetch(`${API_BASE_URL}/api/reports/analytics`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch inventory analytics')
  }
  return data
}

export async function getStockMovementReport(filters = {}) {
  const params = new URLSearchParams()
  if (filters.startDate) params.set('startDate', filters.startDate)
  if (filters.endDate) params.set('endDate', filters.endDate)
  if (filters.type) params.set('type', filters.type)
  const query = params.toString() ? `?${params.toString()}` : ''

  const response = await apiFetch(`${API_BASE_URL}/api/reports/stock-movement${query}`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch stock movement report')
  }
  return data
}

export async function getInventoryValuationReport(category = '') {
  const query = category ? `?category=${encodeURIComponent(category)}` : ''
  const response = await apiFetch(`${API_BASE_URL}/api/reports/valuation${query}`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch valuation report')
  }
  return data
}

export async function getSupplierPerformanceReport() {
  const response = await apiFetch(
    `${API_BASE_URL}/api/reports/supplier-performance`
  )
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch supplier performance')
  }
  return data
}

export async function downloadInventoryCsv(category = '') {
  const query = category ? `?category=${encodeURIComponent(category)}` : ''
  const response = await apiFetch(`${API_BASE_URL}/api/reports/export/csv${query}`)
  if (!response.ok) {
    throw new Error('Failed to export CSV report')
  }
  return response.text()
}
