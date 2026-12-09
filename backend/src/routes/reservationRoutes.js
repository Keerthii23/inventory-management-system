const express = require('express');
const {
  getReservations,
  createReservation,
  releaseReservation,
  fulfillReservation,
} = require('../controllers/reservationController');

const router = express.Router();

router.route('/').get(getReservations).post(createReservation);
router.post('/:id/release', releaseReservation);
router.post('/:id/fulfill', fulfillReservation);

module.exports = router;
