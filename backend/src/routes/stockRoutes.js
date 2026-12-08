const express = require('express');
const { stockIn, stockOut, adjustStock } = require('../controllers/stockController');

const router = express.Router();

router.post('/in', stockIn);
router.post('/out', stockOut);
router.post('/adjust', adjustStock);

module.exports = router;
