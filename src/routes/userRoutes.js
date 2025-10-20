const express = require('express');
const { getUserProfile, updateUserProfile, manageReferrals } = require('../controllers/userController');
const { verifyToken } = require('../middlewares/authMiddleware');

const   router = express.Router();

// Get user profile
router.get('/profile', verifyToken, getUserProfile);

// Update user profile
router.put('/profile', verifyToken, updateUserProfile);

// Manage referrals
router.get('/referrals', verifyToken, manageReferrals);

// Deposits (reuse from depositRoutes)
const { requestDeposit, getDeposits } = require('../controllers/depositController');
router.post('/deposits', verifyToken, requestDeposit);
router.get('/deposits', verifyToken, getDeposits);

// Wallet
router.get('/wallet', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { Wallet } = require('../models');
        const wallet = await Wallet.findById(userId);
        if (!wallet) {
            return res.status(404).json({ message: 'Wallet not found' });
        }
        res.status(200).json(wallet);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
