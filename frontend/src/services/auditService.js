import { API_BASE_URL } from '../config/api'
import { apiFetch, parseApiResponse } from '../utils/apiFetch'


export async function getAuditLogs() {
  const response = await apiFetch(`${API_BASE_URL}/api/audit-logs`)
  return parseApiResponse(response, 'Failed to fetch audit logs')
}
