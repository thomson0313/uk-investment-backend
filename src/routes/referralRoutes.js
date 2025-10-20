const express = require('express');
const { trackClick, getReferralStats, generateShortLink } = require('../controllers/referralController');
const { verifyToken } = require('../middlewares/authMiddleware');

const router = express.Router();

// Public route for tracking clicks
router.get('/track/:referralCode', trackClick);

// Protected routes
router.get('/stats', verifyToken, getReferralStats);
router.post('/short-link', verifyToken, generateShortLink);

module.exports = router;
