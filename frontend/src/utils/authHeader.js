export function getAuthToken() {
  return localStorage.getItem('ims_token')
}

export function getAuthHeaders(extra = {}) {
  const token = getAuthToken()
  return token
    ? { ...extra, Authorization: `Bearer ${token}` }
    : { ...extra }
}
