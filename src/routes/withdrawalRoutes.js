const express = require('express');
const { requestWithdrawal, getWithdrawals } = require('../controllers/withdrawalController');
const { verifyToken } = require('../middlewares/authMiddleware');

const router = express.Router();

// Request a withdrawal
router.post('/', verifyToken, requestWithdrawal);

// Get user's withdrawals
router.get('/', verifyToken, getWithdrawals);

module.exports = router;
