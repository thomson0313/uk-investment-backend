const { Transaction } = require('../models');

const getRecentTransactions = async (req, res) => {
    try {
        const userId = req.user.id;
        const limit = parseInt(req.query.limit) || 20; // Default to 20 recent transactions
        const transactions = await Transaction.find({ userId }).sort({ createdAt: -1 }).limit(limit);
        res.status(200).json(transactions);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = { getRecentTransactions };
