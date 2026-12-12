import { API_BASE_URL } from '../config/api'
import { apiFetch, parseApiResponse } from '../utils/apiFetch'


export async function getDashboardSummary() {
  const response = await apiFetch(`${API_BASE_URL}/api/dashboard/summary`)
  return parseApiResponse(response, 'Failed to fetch dashboard summary')
}
