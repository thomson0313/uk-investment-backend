const { User, Commission, Conversion, Click } = require('../models');

const getUserProfile = async (req, res) => {
    try {
        const userId = req.user.id; // Assuming user ID is stored in req.user
        const user = await User.findById(userId).select('-password'); // Exclude password from response
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateUserProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { name, email, balance } = req.body;

        const updatedUser = await User.findByIdAndUpdate(userId, { name, email, balance }, { new: true }).select('-password');
        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const manageReferrals = async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Get downline up to 3 levels
        const level1 = await User.find({ referredBy: userId }).select('name email referralCode');
        const level2Ids = level1.map(u => u._id);
        const level2 = await User.find({ referredBy: { $in: level2Ids } }).select('name email referralCode');
        const level3Ids = level2.map(u => u._id);
        const level3 = await User.find({ referredBy: { $in: level3Ids } }).select('name email referralCode');

        // Earnings summary
        const commissions = await Commission.find({ referrerId: userId }).populate('userId', 'name');
        const earningsByLevel = commissions.reduce((acc, c) => {
            acc[c.level] = (acc[c.level] || 0) + c.amount;
            return acc;
        }, {});

        // Conversions
        const conversions = await Conversion.find({ referrerCode: user.referralCode });

        // Clicks
        const clicks = await Click.find({ referralCode: user.referralCode });

        res.status(200).json({
            referralCode: user.referralCode,
            downline: { level1, level2, level3 },
            earnings: earningsByLevel,
            totalEarnings: user.referralEarnings.reduce((sum, e) => sum + e.amount, 0),
            conversions: conversions.length,
            clicks: clicks.length,
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = { getUserProfile, updateUserProfile, manageReferrals };
