const express = require('express');
const { stockIn } = require('../controllers/stockController');

const router = express.Router();

router.post('/in', stockIn);

module.exports = router;
