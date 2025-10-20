const mongoose = require('mongoose');
const { Withdrawal, User, Transaction } = require('../models');

const requestWithdrawal = async (req, res) => {
    try {
        const userId = req.user.id;
        const { amount, network, address } = req.body;
        const withdrawalAmount = parseFloat(amount);

        if (isNaN(withdrawalAmount) || withdrawalAmount <= 0) {
            return res.status(400).json({ message: 'Invalid amount' });
        }

        const user = await User.findById(userId);
        const currentBalance = parseFloat(user.balance.toString());
        if (currentBalance < withdrawalAmount) {
            return res.status(400).json({ message: 'Insufficient balance' });
        }

        // Subtract amount from balance
        const newBalance = currentBalance - withdrawalAmount;
        user.balance = mongoose.Types.Decimal128.fromString(newBalance.toString());
        await user.save();

        const withdrawal = new Withdrawal({
            userId,
            amount: mongoose.Types.Decimal128.fromString(withdrawalAmount.toString()),
            network,
            address,
        });
        await withdrawal.save();

        // Create transaction record
        const transaction = new Transaction({
            userId,
            type: 'withdrawal',
            amount: mongoose.Types.Decimal128.fromString(withdrawalAmount.toString()),
            description: `Withdrawal request to ${network} ${address}`,
            status: 'pending',
        });
        await transaction.save();

        res.status(201).json({ message: 'Withdrawal requested', withdrawal, newBalance: user.balance });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getWithdrawals = async (req, res) => {
    try {
        const userId = req.user.id;
        const withdrawals = await Withdrawal.find({ userId });
        res.status(200).json(withdrawals);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = { requestWithdrawal, getWithdrawals };
