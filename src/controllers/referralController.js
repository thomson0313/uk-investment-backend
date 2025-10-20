const { Click, Conversion, User, Deposit, Withdrawal } = require('../models');
const shortid = require('shortid'); // Assume installed later

const trackClick = async (req, res) => {
    try {
        const { referralCode } = req.params;
        const ip = req.ip || req.connection.remoteAddress;
        const userAgent = req.get('User-Agent');

        await Click.create({ referralCode, ip, userAgent });

        res.status(200).json({ message: 'Click tracked' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getReferralStats = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const clicks = await Click.find({ referralCode: user.referralCode });
        const conversions = await Conversion.find({ referrerCode: user.referralCode });

        // Find referred users up to 3 levels
        const level1Users = await User.find({ referredBy: userId }).select('_id');
        const level1Ids = level1Users.map(u => u._id);

        const level2Users = await User.find({ referredBy: { $in: level1Ids } }).select('_id');
        const level2Ids = level2Users.map(u => u._id);

        const level3Users = await User.find({ referredBy: { $in: level2Ids } }).select('_id');
        const level3Ids = level3Users.map(u => u._id);

        const referredUserIds = [...level1Ids, ...level2Ids, ...level3Ids];

        const depositSum = await Deposit.aggregate([
            { $match: { userId: { $in: referredUserIds } } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);

        const withdrawalSum = await Withdrawal.aggregate([
            { $match: { userId: { $in: referredUserIds } } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);

        const totalDeposits = depositSum.length > 0 ? depositSum[0].total : 0;
        const totalWithdrawals = withdrawalSum.length > 0 ? withdrawalSum[0].total : 0;

        res.status(200).json({
            clicks: clicks.length,
            conversions: conversions.length,
            conversionRate: clicks.length > 0 ? (conversions.length / clicks.length) * 100 : 0,
            totalDeposits,
            totalWithdrawals
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const generateShortLink = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const { utm_source, utm_medium, utm_campaign } = req.body;
        const shortId = shortid.generate();
        const shortLink = `${process.env.BASE_URL}/r/${shortId}?ref=${user.referralCode}&utm_source=${utm_source}&utm_medium=${utm_medium}&utm_campaign=${utm_campaign}`;

        // Store shortId to referralCode mapping (extend Click model or new model, but for now mock)
        // For simplicity, assume we store in Click or new model, but skip for now.

        res.status(200).json({ shortLink });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = { trackClick, getReferralStats, generateShortLink };
