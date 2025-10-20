const express = require('express');
const { invest, getInvestments, getBalanceAnalytics, getAllInvestmentPlans } = require('../controllers/investmentController');
const { verifyToken } = require('../middlewares/authMiddleware');

const router = express.Router();

// Invest
router.post('/', verifyToken, invest);

// Get investments
router.get('/', verifyToken, getInvestments);

// Get balance analytics
router.get('/analytics', verifyToken, getBalanceAnalytics);

// Get all investment plans (public)
router.get('/plans', getAllInvestmentPlans);

module.exports = router;
    