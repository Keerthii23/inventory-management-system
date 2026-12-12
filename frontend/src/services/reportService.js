import { apiFetch, parseApiResponse } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getInventoryAnalytics() {
  const response = await apiFetch(`${API_BASE_URL}/api/reports/analytics`)
  return parseApiResponse(response, 'Failed to fetch inventory analytics')
}

export async function getStockMovementReport(filters = {}) {
  const params = new URLSearchParams()
  if (filters.startDate) params.set('startDate', filters.startDate)
  if (filters.endDate) params.set('endDate', filters.endDate)
  if (filters.type) params.set('type', filters.type)
  const query = params.toString() ? `?${params.toString()}` : ''

  const response = await apiFetch(`${API_BASE_URL}/api/reports/stock-movement${query}`)
  return parseApiResponse(response, 'Failed to fetch stock movement report')
}

export async function getInventoryValuationReport(category = '') {
  const query = category ? `?category=${encodeURIComponent(category)}` : ''
  const response = await apiFetch(`${API_BASE_URL}/api/reports/valuation${query}`)
  return parseApiResponse(response, 'Failed to fetch valuation report')
}

export async function getSupplierPerformanceReport() {
  const response = await apiFetch(
    `${API_BASE_URL}/api/reports/supplier-performance`
  )
  return parseApiResponse(response, 'Failed to fetch supplier performance')
}

export async function downloadInventoryCsv(category = '') {
  const query = category ? `?category=${encodeURIComponent(category)}` : ''
  const response = await apiFetch(`${API_BASE_URL}/api/reports/export/csv${query}`)
  if (!response.ok) {
    throw new Error('Failed to export CSV report')
  }
  return response.text()
}
