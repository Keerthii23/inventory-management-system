import { apiFetch, parseApiResponse } from '../utils/apiFetch'
import { getAuthHeaders } from '../utils/authHeader'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getProducts(filters = {}) {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.category) params.set('category', filters.category)
  if (filters.supplierId) params.set('supplierId', filters.supplierId)
  if (filters.warehouseId) params.set('warehouseId', filters.warehouseId)
  if (filters.stockStatus) params.set('stockStatus', filters.stockStatus)
  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    params.set('minPrice', filters.minPrice)
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    params.set('maxPrice', filters.maxPrice)
  }
  if (filters.sortBy) params.set('sortBy', filters.sortBy)
  if (filters.sortOrder) params.set('sortOrder', filters.sortOrder)
  if (filters.page) params.set('page', filters.page)
  if (filters.limit) params.set('limit', filters.limit)
  const query = params.toString() ? `?${params.toString()}` : ''

  const response = await apiFetch(`${API_BASE_URL}/api/products${query}`)
  return parseApiResponse(response, 'Failed to fetch products')
}

export async function getLowStockProducts() {
  const response = await apiFetch(`${API_BASE_URL}/api/products/low-stock`)
  return parseApiResponse(response, 'Failed to fetch low-stock products')
}

export async function getExpiringProducts(days = 30) {
  const response = await apiFetch(
    `${API_BASE_URL}/api/products/expiring?days=${encodeURIComponent(days)}`
  )
  return parseApiResponse(response, 'Failed to fetch expiring products')
}

export async function getProductById(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/products/${id}`)
  return parseApiResponse(response, 'Failed to fetch product')
}

export async function addProduct(productData) {
  const response = await apiFetch(`${API_BASE_URL}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(productData),
  })

  return parseApiResponse(response, 'Failed to add product')
}

export async function updateProduct(id, productData) {
  const response = await apiFetch(`${API_BASE_URL}/api/products/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(productData),
  })

  return parseApiResponse(response, 'Failed to update product')
}

export async function deleteProduct(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/products/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })

  return parseApiResponse(response, 'Failed to delete product')
}

export async function bulkImportProducts(products) {
  const response = await apiFetch(`${API_BASE_URL}/api/products/bulk-import`, {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ products }),
  })
  return parseApiResponse(response, 'Failed to import products')
}
