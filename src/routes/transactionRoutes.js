const express = require('express');
const { getRecentTransactions } = require('../controllers/transactionController');
const { verifyToken } = require('../middlewares/authMiddleware');

const router = express.Router();

// Get recent transactions for the user
router.get('/', verifyToken, getRecentTransactions);

module.exports = router;
