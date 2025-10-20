const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const withdrawalRoutes = require('./routes/withdrawalRoutes');
const adminRoutes = require('./routes/adminRoutes');
const referralRoutes = require('./routes/referralRoutes');
const depositRoutes = require('./routes/depositRoutes');
const investmentRoutes = require('./routes/investmentRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const errorHandler = require('./middlewares/errorHandler');
const { Config, InvestmentPlan } = require('./models');
const { runDailyInvestmentInterest } = require('./utils/investmentJob');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files for admin panel
app.use(express.static('admin-panel'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/deposits', depositRoutes);
app.use('/api/investments', investmentRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/withdrawals', withdrawalRoutes);
// Initialize config and investment plans if not exists
const initConfig = async () => {
    const existingConfig = await Config.findOne();
    if (!existingConfig) {
        const config = new Config();
        await config.save();
        console.log('Default config created');
    }
}
initConfig();

// Start settlement and investment jobs
runDailyInvestmentInterest();

// Error handling middleware
app.use(errorHandler);

// Export the app
module.exports = app;
