import { apiFetch, parseApiResponse } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getAuditLogs() {
  const response = await apiFetch(`${API_BASE_URL}/api/audit-logs`)
  return parseApiResponse(response, 'Failed to fetch audit logs')
}
