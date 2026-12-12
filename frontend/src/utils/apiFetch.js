export async function apiFetch(url, options = {}) {
  const token = localStorage.getItem('ims_token')
  const headers = new Headers(options.headers || {})

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(url, { ...options, headers })

  if (response.status === 401 && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ims:unauthorized'))
  }

  return response
}

export async function parseApiResponse(response, fallbackMessage = 'Request failed') {
  const data = await response.json()

  if (!response.ok) {
    const error = new Error(data.message || fallbackMessage)
    error.status = response.status
    throw error
  }

  return data
}
