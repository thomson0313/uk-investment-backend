const mongoose = require('mongoose');
const { Investment, InvestmentPlan, User, Transaction } = require('../models');

const invest = async (req, res) => {
    try {
        const userId = req.user.id;
        const { planName, amount } = req.body;

        const plan = await InvestmentPlan.findOne({ planName });
        if (!plan) {
            return res.status(404).json({ message: 'Investment plan not found' });
        }

        if (amount < plan.minAmount) {
            return res.status(400).json({ message: `Minimum investment is ${plan.minAmount}` });
        }

        const user = await User.findById(userId);
        if (parseFloat(user.balance.toString()) < amount) {
            return res.status(400).json({ message: 'Insufficient balance' });
        }

        // Deduct balance
        user.balance = new mongoose.Types.Decimal128((parseFloat(user.balance.toString()) - amount).toString());
        await user.save();

        // Create transaction for debit
        const transactionDebit = new Transaction({
            userId,
            type: 'investment_debit',
            amount,
            description: `Investment in ${planName} plan`,
        });
        await transactionDebit.save();

        // Create investment
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + plan.durationDays);

        const investment = new Investment({
            userId,
            planId: plan._id,
            amount,
            endDate,
        });
        await investment.save();

        res.status(201).json({ message: 'Investment created successfully', investment });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getInvestments = async (req, res) => {
    try {
        const userId = req.user.id;
        const investments = await Investment.find({ userId }).populate('planId');
        res.status(200).json(investments);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getBalanceAnalytics = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        const totalBalance = parseFloat(user.balance.toString());

        const commissionEarnings = user.referralEarnings.reduce((sum, e) => sum + e.amount, 0);

        const investmentEarnings = user.investmentEarnings.reduce((sum, e) => sum + e.amount, 0);

        const totalInvested = await Investment.aggregate([
            { $match: { userId: mongoose.Types.ObjectId(userId) } },
            { $group: { _id: null, total: { $sum: { $toDouble: '$amount' } } } }
        ]);
        const totalInvestedAmount = totalInvested.length > 0 ? totalInvested[0].total : 0;

        const profitFromInvestments = investmentEarnings;

        res.status(200).json({
            totalBalance,
            commissionEarnings,
            investmentEarnings,
            totalInvested: totalInvestedAmount,
            profitFromInvestments,
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const accrueInterest = async (req, res) => {
    try {
        const now = new Date();
        const activeInvestments = await Investment.find({ status: 'active' }).populate('planId');

        for (const investment of activeInvestments) {
            const plan = investment.planId;
            const dailyInterest = parseFloat(investment.amount.toString()) * plan.interestRate;

            // Add to totalInterest
            investment.totalInterest = new mongoose.Types.Decimal128((parseFloat(investment.totalInterest.toString()) + dailyInterest).toString());

            // Add to user balance
            const user = await User.findById(investment.userId);
            user.balance = new mongoose.Types.Decimal128((parseFloat(user.balance.toString()) + dailyInterest).toString());

            // Add to investmentEarnings
            user.investmentEarnings.push({ investmentId: investment._id, amount: dailyInterest });

            await user.save();

            // Check if endDate passed
            if (now >= investment.endDate) {
                investment.status = 'completed';
            }

            await investment.save();
        }

        res.status(200).json({ message: 'Interest accrued successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getAllInvestmentPlans = async (req, res) => {
    try {
        const plans = await InvestmentPlan.find();
        res.status(200).json(plans);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = { invest, getInvestments, getBalanceAnalytics, accrueInterest, getAllInvestmentPlans };
