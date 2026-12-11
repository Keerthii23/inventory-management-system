import { apiFetch } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getReservations() {
  const response = await apiFetch(`${API_BASE_URL}/api/reservations`)
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to fetch reservations')
  return data
}

export async function createReservation(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to create reservation')
  return data
}

export async function releaseReservation(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/reservations/${id}/release`, {
    method: 'POST',
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to release reservation')
  return data
}

export async function fulfillReservation(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/reservations/${id}/fulfill`, {
    method: 'POST',
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Failed to fulfill reservation')
  return data
}
