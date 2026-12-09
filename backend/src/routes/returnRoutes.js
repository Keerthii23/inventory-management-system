const express = require('express');
const { getReturns, createReturn } = require('../controllers/returnController');

const router = express.Router();

router.route('/').get(getReturns).post(createReturn);

module.exports = router;
