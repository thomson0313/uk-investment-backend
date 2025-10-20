const { User, Config, Commission, Deposit, Click, Conversion, Settlement, Transaction, Withdrawal, InvestmentPlan, Investment } = require('../models');
const { triggerCommissions } = require('./depositController');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const csv = require('csv-writer').createObjectCsvWriter; // Assume installed
const mongoose = require('mongoose');
const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email, role: 'admin' });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
        res.status(200).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const viewUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const blockUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByIdAndUpdate(id, { status: 'blocked' }, { new: true });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({ message: 'User blocked', user });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const unblockUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByIdAndUpdate(id, { status: 'active' }, { new: true });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({ message: 'User unblocked', user });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const manageDeposits = async (req, res) => {
    try {
        const deposits = await Deposit.find().populate('userId', 'name email');
        res.status(200).json(deposits);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const confirmDeposit = async (req, res) => {
    try {
        const { id } = req.params;
        const deposit = await Deposit.findById(id).populate('userId');
        if (!deposit) {
            return res.status(404).json({ message: 'Deposit not found' });
        }
        if (deposit.status === 'confirmed') {
            return res.status(400).json({ message: 'Deposit already confirmed' });
        }
        deposit.status = 'confirmed';
        await deposit.save();

        // Add to user balance
        const user = deposit.userId;
        user.balance = new mongoose.Types.Decimal128((parseFloat(user.balance.toString()) + parseFloat(deposit.amount.toString())).toString());
        await user.save();

        // Create transaction
        const transaction = new Transaction({
            userId: user._id,
            type: 'deposit',
            amount: deposit.amount,
            description: `Deposit confirmed`,
        });
        await transaction.save();

        // Trigger commissions
        await triggerCommissions(user._id, parseFloat(deposit.amount.toString()));

        res.status(200).json({ message: 'Deposit confirmed', deposit });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const settleCommission = async (req, res) => {
    try {
        const { id } = req.params;
        const commission = await Commission.findById(id).populate('userId');
        if (!commission) {
            return res.status(404).json({ message: 'Commission not found' });
        }
        if (commission.status === 'settled') {
            return res.status(400).json({ message: 'Commission already settled' });
        }
        commission.status = 'settled';
        commission.settledAt = new Date();
        await commission.save();

        // Add to user balance
        const user = commission.userId;
        user.balance = new mongoose.Types.Decimal128((parseFloat(user.balance.toString()) + parseFloat(commission.amount.toString())).toString());
        await user.save();

        // Create transaction
        const transaction = new Transaction({
            userId: user._id,
            type: 'commission',
            amount: commission.amount,
            description: `Commission settled for level ${commission.level}`,
        });
        await transaction.save();

        res.status(200).json({ message: 'Commission settled', commission });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const manageWithdrawals = async (req, res) => {
    try {
        const withdrawals = await Withdrawal.find().populate('userId', 'name email');
        res.status(200).json(withdrawals);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const approveWithdrawal = async (req, res) => {
    try {
        const { id } = req.params;
        const withdrawal = await Withdrawal.findById(id).populate('userId');
        if (!withdrawal) {
            return res.status(404).json({ message: 'Withdrawal not found' });
        }
        if (withdrawal.status !== 'pending') {
            return res.status(400).json({ message: 'Withdrawal not pending' });
        }
        withdrawal.status = 'approved';
        await withdrawal.save();

        // Deduct balance
        const user = withdrawal.userId;
        user.balance = new mongoose.Types.Decimal128((parseFloat(user.balance.toString()) - parseFloat(withdrawal.amount.toString())).toString());
        await user.save();

        // Create transaction
        const transaction = new Transaction({
            userId: user._id,
            type: 'withdrawal',
            amount: withdrawal.amount,
            description: `Withdrawal approved`,
        });
        await transaction.save();

        res.status(200).json({ message: 'Withdrawal approved', withdrawal });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getAnalytics = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalDeposits = await Deposit.aggregate([{ $match: { status: 'confirmed' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
        const totalCommissions = await Commission.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]);
        const clicks = await Click.countDocuments();
        const conversions = await Conversion.countDocuments();
        const funnel = {
            clicks,
            signups: await Conversion.countDocuments({ type: 'signup' }),
            deposits: await Conversion.countDocuments({ type: 'deposit' }),
        };
        const roi = totalDeposits[0]?.total ? (totalCommissions[0]?.total / totalDeposits[0].total) * 100 : 0;

        res.status(200).json({
            totalUsers,
            totalDeposits: totalDeposits[0]?.total || 0,
            totalCommissions: totalCommissions[0]?.total || 0,
            funnel,
            roi,
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateCommissionLevel1 = async (req, res) => {
    try {
        const { level1 } = req.body;
        const decimalLevel1 = level1 / 100; // Convert percentage to decimal
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ commissionRates: { level1: decimalLevel1 } });
        } else {
            if (!config.commissionRates) config.commissionRates = {};
            config.commissionRates.level1 = decimalLevel1;
        }
        await config.save();
        res.status(200).json({ message: 'Level 1 commission rate updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateCommissionLevel2 = async (req, res) => {
    try {
        const { level2 } = req.body;
        const decimalLevel2 = level2 / 100; // Convert percentage to decimal
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ commissionRates: { level2: decimalLevel2 } });
        } else {
            if (!config.commissionRates) config.commissionRates = {};
            config.commissionRates.level2 = decimalLevel2;
        }
        await config.save();
        res.status(200).json({ message: 'Level 2 commission rate updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateCommissionLevel3 = async (req, res) => {
    try {
        const { level3 } = req.body;
        const decimalLevel3 = level3 / 100; // Convert percentage to decimal
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ commissionRates: { level3: decimalLevel3 } });
        } else {
            if (!config.commissionRates) config.commissionRates = {};
            config.commissionRates.level3 = decimalLevel3;
        }
        await config.save();
        res.status(200).json({ message: 'Level 3 commission rate updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateDepositMin = async (req, res) => {
    try {
        const { depositMin } = req.body;
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ depositMin });
        } else {
            config.depositMin = depositMin;
        }
        await config.save();
        res.status(200).json({ message: 'Minimum deposit updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateDepositMax = async (req, res) => {
    try {
        const { depositMax } = req.body;
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ depositMax });
        } else {
            config.depositMax = depositMax;
        }
        await config.save();
        res.status(200).json({ message: 'Maximum deposit updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateAddressBSC = async (req, res) => {
    try {
        const { depositAddressBSC } = req.body;
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ depositAddressBSC });
        } else {
            config.depositAddressBSC = depositAddressBSC;
        }
        await config.save();
        res.status(200).json({ message: 'BSC address updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateAddressERC20 = async (req, res) => {
    try {
        const { depositAddressERC20 } = req.body;
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ depositAddressERC20 });
        } else {
            config.depositAddressERC20 = depositAddressERC20;
        }
        await config.save();
        res.status(200).json({ message: 'ERC20 address updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateAddressTRC20 = async (req, res) => {
    try {
        const { depositAddressTRC20 } = req.body;
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ depositAddressTRC20 });
        } else {
            config.depositAddressTRC20 = depositAddressTRC20;
        }
        await config.save();
        res.status(200).json({ message: 'TRC20 address updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateFbPixel = async (req, res) => {
    try {
        const { fbPixelId } = req.body;
        let config = await Config.findOne();
        if (!config) {
            config = new Config({ fbPixelId });
        } else {
            config.fbPixelId = fbPixelId;
        }
        await config.save();
        res.status(200).json({ message: 'FB Pixel updated', config });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const resetUserPassword = async (req, res) => {
    try {
        const { email, newPassword } = req.body;
        if (!email || !newPassword) {
            return res.status(400).json({ message: 'Email and new password are required' });
        }
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();
        res.status(200).json({ message: 'User password reset successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getConfig = async (req, res) => {
    try {
        const config = await Config.findOne();
        if (!config) {
            return res.status(404).json({ message: 'Config not found' });
        }
        // Convert commission rates from decimal to percentage for display
        const configResponse = config.toObject();
        if (configResponse.commissionRates) {
            configResponse.commissionRates.level1 = (configResponse.commissionRates.level1 * 100).toFixed(2);
            configResponse.commissionRates.level2 = (configResponse.commissionRates.level2 * 100).toFixed(2);
            configResponse.commissionRates.level3 = (configResponse.commissionRates.level3 * 100).toFixed(2);
        }
        res.status(200).json(configResponse);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const exportCSV = async (req, res) => {
    try {
        const { type } = req.params; // e.g., users, commissions
        let data = [];
        let csvWriter;

        if (type === 'users') {
            data = await User.find().select('name email referralCode balance');
            csvWriter = csv({
                path: 'users.csv',
                header: [
                    { id: 'name', title: 'Name' },
                    { id: 'email', title: 'Email' },
                    { id: 'referralCode', title: 'Referral Code' },
                    { id: 'balance', title: 'Balance' },
                ],
            });
        } else if (type === 'commissions') {
            const commissions = await Commission.find().populate('userId referrerId', 'name');
            data = commissions.map(c => ({
                user: c.userId.name,
                referrer: c.referrerId ? c.referrerId.name : 'N/A',
                level: c.level,
                amount: c.amount.toString(),
                status: c.status
            }));
            csvWriter = csv({
                path: 'commissions.csv',
                header: [
                    { id: 'user', title: 'User' },
                    { id: 'referrer', title: 'Referrer' },
                    { id: 'level', title: 'Level' },
                    { id: 'amount', title: 'Amount' },
                    { id: 'status', title: 'Status' },
                ],
            });
        }

        await csvWriter.writeRecords(data);
        res.download(`${type}.csv`);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getAllUserInvestments = async (req, res) => {
    try {
        const investments = await Investment.find().populate('userId', 'name email').populate('planId', 'planName');
        res.status(200).json(investments);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getInvestmentPlans = async (req, res) => {
    try {
        const plans = await InvestmentPlan.find();
        res.status(200).json(plans);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getInvestmentDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const investment = await Investment.findById(id).populate('userId', 'name email investmentEarnings').populate('planId', 'planName');
        if (!investment) {
            return res.status(404).json({ message: 'Investment not found' });
        }
        // Filter investmentEarnings for this specific investment
        const user = await User.findById(investment.userId._id);
        const earnings = user.investmentEarnings.filter(earning => !earning.investmentId || earning.investmentId.toString() === id);
        investment.userId.investmentEarnings = earnings;
        res.status(200).json(investment);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const createInvestmentPlan = async (req, res) => {
    try {
        const { planName, minAmount, interestRate, durationDays } = req.body;
        const plan = new InvestmentPlan({ planName, minAmount, interestRate, durationDays });
        await plan.save();
        res.status(201).json({ message: 'Investment plan created', plan });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateInvestmentPlan = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = {};
        if (req.body.planName !== undefined) updateData.planName = req.body.planName;
        if (req.body.minAmount !== undefined) updateData.minAmount = req.body.minAmount;
        if (req.body.interestRate !== undefined) updateData.interestRate = req.body.interestRate;
        if (req.body.durationDays !== undefined) updateData.durationDays = req.body.durationDays;
        const plan = await InvestmentPlan.findByIdAndUpdate(id, updateData, { new: true });
        if (!plan) {
            return res.status(404).json({ message: 'Investment plan not found' });
        }
        res.status(200).json({ message: 'Investment plan updated', plan });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const deleteInvestmentPlan = async (req, res) => {
    try {
        const { id } = req.params;
        const plan = await InvestmentPlan.findByIdAndDelete(id);
        if (!plan) {
            return res.status(404).json({ message: 'Investment plan not found' });
        }
        res.status(200).json({ message: 'Investment plan deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = { adminLogin, viewUsers, blockUser, unblockUser, manageDeposits, confirmDeposit, settleCommission, manageWithdrawals, approveWithdrawal, getAnalytics, updateCommissionLevel1, updateCommissionLevel2, updateCommissionLevel3, updateDepositMin, updateDepositMax, updateAddressBSC, updateAddressERC20, updateAddressTRC20, updateFbPixel, resetUserPassword, getConfig, exportCSV, getAllUserInvestments, getInvestmentPlans, getInvestmentDetails, createInvestmentPlan, updateInvestmentPlan, deleteInvestmentPlan };
