const express = require('express');
const { requestDeposit, getDeposits } = require('../controllers/depositController');
const { verifyToken } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/', verifyToken, requestDeposit);
router.get('/', verifyToken, getDeposits);

module.exports = router;
