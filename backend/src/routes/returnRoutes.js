const express = require('express');
const { getReturns, createReturn } = require('../controllers/returnController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(getReturns).post(createReturn);

module.exports = router;
