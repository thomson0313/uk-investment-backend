const express = require('express');
const User = require('../models/user'); // Make sure this exists
const AuthController = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddleware');

const authController = new AuthController(User);

const router = express.Router();

// User registration
router.post('/register', authController.register.bind(authController));

// User login
router.post('/login', authController.login.bind(authController));

// User logout
router.post('/logout', verifyToken, authController.logout.bind(authController));

// Password reset
router.post('/reset-password', authController.resetPassword.bind(authController));

// Change password
router.post('/change-password', verifyToken, authController.changePassword.bind(authController));

// Get user device/IP information
router.get('/device-info', verifyToken, authController.trackDevice.bind(authController));

// Verify JWT token
router.get('/verify', verifyToken, (req, res) => {
    res.status(200).json({ user: req.user });
});

module.exports = router;
