import { apiFetch, parseApiResponse } from '../utils/apiFetch'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getReservations() {
  const response = await apiFetch(`${API_BASE_URL}/api/reservations`)
  return parseApiResponse(response, 'Failed to fetch reservations')
}

export async function createReservation(payload) {
  const response = await apiFetch(`${API_BASE_URL}/api/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseApiResponse(response, 'Failed to create reservation')
}

export async function releaseReservation(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/reservations/${id}/release`, {
    method: 'POST',
  })
  return parseApiResponse(response, 'Failed to release reservation')
}

export async function fulfillReservation(id) {
  const response = await apiFetch(`${API_BASE_URL}/api/reservations/${id}/fulfill`, {
    method: 'POST',
  })
  return parseApiResponse(response, 'Failed to fulfill reservation')
}
