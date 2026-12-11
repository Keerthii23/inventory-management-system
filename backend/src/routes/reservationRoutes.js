const express = require('express');
const {
  getReservations,
  createReservation,
  releaseReservation,
  fulfillReservation,
} = require('../controllers/reservationController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(getReservations).post(createReservation);
router.post('/:id/release', releaseReservation);
router.post('/:id/fulfill', fulfillReservation);

module.exports = router;
