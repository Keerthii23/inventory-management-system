const express = require('express');
const { stockIn, stockOut } = require('../controllers/stockController');

const router = express.Router();

router.post('/in', stockIn);
router.post('/out', stockOut);

module.exports = router;
