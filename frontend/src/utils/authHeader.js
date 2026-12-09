export function getAuthHeaders(extra = {}) {
  const token = localStorage.getItem('ims_token')
  return token
    ? { ...extra, Authorization: `Bearer ${token}` }
    : { ...extra }
}
