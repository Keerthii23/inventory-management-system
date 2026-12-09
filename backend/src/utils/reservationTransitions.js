function getReservationTransitionError(reservation, action) {
  if (!reservation) return { statusCode: 404, message: 'Reservation not found' };
  if (reservation.status !== 'ACTIVE') {
    return { statusCode: 409, message: `Only active reservations can be ${action}` };
  }
  return null;
}

module.exports = { getReservationTransitionError };
