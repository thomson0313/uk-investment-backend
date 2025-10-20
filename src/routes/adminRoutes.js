const express = require('express');
const { adminLogin, viewUsers, blockUser, unblockUser, manageDeposits, confirmDeposit, settleCommission, manageWithdrawals, approveWithdrawal, getAnalytics, updateCommissionLevel1, updateCommissionLevel2, updateCommissionLevel3, updateDepositMin, updateDepositMax, updateAddressBSC, updateAddressERC20, updateAddressTRC20, updateFbPixel, resetUserPassword, getConfig, exportCSV, getAllUserInvestments, getInvestmentPlans, getInvestmentDetails, createInvestmentPlan, updateInvestmentPlan, deleteInvestmentPlan     } = require('../controllers/adminController');
const { accrueInterest } = require('../controllers/investmentController');
const { verifyToken, isAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/login', adminLogin);
router.get('/users', verifyToken, isAdmin, viewUsers);
router.post('/users/block/:id', verifyToken, isAdmin, blockUser);
router.post('/users/unblock/:id', verifyToken, isAdmin, unblockUser);
router.get('/deposits', verifyToken, isAdmin, manageDeposits);
router.post('/deposits/confirm/:id', verifyToken, isAdmin, confirmDeposit);
router.post('/commissions/settle/:id', verifyToken, isAdmin, settleCommission);
router.get('/withdrawals', verifyToken, isAdmin, manageWithdrawals);
router.post('/withdrawals/approve/:id', verifyToken, isAdmin, approveWithdrawal);
const { Commission } = require('../models');

router.get('/commissions', verifyToken, isAdmin, async (req, res) => {
    try {
        const commissions = await Commission.find().populate('userId referrerId', 'name');
        res.status(200).json(commissions);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
router.get('/analytics', verifyToken, isAdmin, getAnalytics);
router.put('/config/commission/level1', verifyToken, isAdmin, updateCommissionLevel1);
router.put('/config/commission/level2', verifyToken, isAdmin, updateCommissionLevel2);
router.put('/config/commission/level3', verifyToken, isAdmin, updateCommissionLevel3);
router.put('/config/deposit-limits/min', verifyToken, isAdmin, updateDepositMin);
router.put('/config/deposit-limits/max', verifyToken, isAdmin, updateDepositMax);
router.put('/config/address/bsc', verifyToken, isAdmin, updateAddressBSC);
router.put('/config/address/erc20', verifyToken, isAdmin, updateAddressERC20);
router.put('/config/address/trc20', verifyToken, isAdmin, updateAddressTRC20);
router.put('/config/fb-pixel', verifyToken, isAdmin, updateFbPixel);
router.post('/users/reset-password', verifyToken, isAdmin, resetUserPassword);
router.get('/config', verifyToken, isAdmin, getConfig);
router.get('/all-user-investments', verifyToken, isAdmin, getAllUserInvestments);
router.get('/investment/:id', verifyToken, isAdmin, getInvestmentDetails);
router.get('/investment-plans', verifyToken, isAdmin, getInvestmentPlans);
router.post('/investment-plans', verifyToken, isAdmin, createInvestmentPlan);
router.put('/investment-plans/:id', verifyToken, isAdmin, updateInvestmentPlan);
router.delete('/investment-plans/:id', verifyToken, isAdmin, deleteInvestmentPlan);
router.get('/export/:type', verifyToken, isAdmin, exportCSV);
router.post('/accrue-interest', verifyToken, isAdmin, accrueInterest);

module.exports = router;
