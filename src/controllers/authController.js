    const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Conversion } = require('../models');
const MultiChainWallet = require('../utils/walletUtils');

class AuthController {
    constructor(User) {
        this.User = User;
    }

    async register(req, res) {
        try {
            const { name, email, password, referralCode } = req.body;
            if (!name || !email || !password) {
                return res.status(400).json({ message: 'All fields are required' });
            }
            const existingUser = await this.User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ message: 'User already exists' });
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            const newReferralCode = crypto.randomBytes(4).toString('hex').toUpperCase(); // e.g., ABCD1234
            let referredBy = null;
            if (referralCode) {
                const referrer = await this.User.findOne({ referralCode });
                if (referrer) {
                    referredBy = referrer._id;
                }
            }
            const user = new this.User({ name, email, password: hashedPassword, referralCode: newReferralCode, referredBy });
            await user.save();

            // Create wallet
            const walletGenerator = new MultiChainWallet();
            await walletGenerator.generateWallet(user._id);

            // Log conversion
            if (referralCode) {
                await Conversion.create({ userId: user._id, referrerCode: referralCode, type: 'signup' });
            }

            res.status(201).json({ message: 'User registered successfully', referralCode: newReferralCode });
        } catch (error) {
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }

    async login(req, res) {
        try {
            const { identifier, password } = req.body;
            if (!identifier || !password) {
                return res.status(400).json({ message: 'Identifier (email or username) and password are required' });
            }
            const user = await this.User.findOne({ $or: [{ email: identifier }, { name: identifier }] });
            if (!user) {
                return res.status(400).json({ message: 'Invalid credentials' });
            }
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return res.status(400).json({ message: 'Invalid credentials' });
            }
            const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '24h' });
            res.status(200).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
        } catch (error) {
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }

    async logout(req, res) {
        // For stateless JWT, logout can be handled on client side by removing token
        res.status(200).json({ message: 'Logged out successfully' });
    }

    async changePassword(req, res) {
        try {
            const { oldPassword, newPassword } = req.body;
            if (!oldPassword || !newPassword) {
                return res.status(400).json({ message: 'Old password and new password are required' });
            }
            const user = await this.User.findById(req.user.id);
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }
            const isMatch = await bcrypt.compare(oldPassword, user.password);
            if (!isMatch) {
                return res.status(400).json({ message: 'Old password is incorrect' });
            }
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            user.password = hashedPassword;
            await user.save();
            res.status(200).json({ message: 'Password changed successfully' });
        } catch (error) {
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }

    async resetPassword(req, res) {
        // Implement password reset logic, e.g., send email with reset link
        res.status(200).json({ message: 'Password reset not implemented yet' });
    }

    async trackDevice(req, res) {
        // Track device/IP
        const ip = req.ip || req.connection.remoteAddress;
        const userAgent = req.get('User-Agent');
        res.status(200).json({ ip, userAgent });
    }
}

module.exports = AuthController;
