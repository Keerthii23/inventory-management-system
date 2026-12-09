const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getInventoryAnalytics() {
  const response = await fetch(`${API_BASE_URL}/api/reports/analytics`)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch inventory analytics')
  }
  return data
}
