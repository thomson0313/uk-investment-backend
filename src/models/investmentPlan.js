const mongoose = require('mongoose');

const investmentPlanSchema = new mongoose.Schema({
    planName: {
        type: String,
        required: true,
        unique: true,
    },
    minAmount: {
        type: Number,
        required: true,
    },
    interestRate: {
        type: Number,
        required: true, // daily interest rate, e.g., 0.01 for 1%
    },
    durationDays: {
        type: Number,
        required: true,
    },
}, { timestamps: true });

module.exports = mongoose.model('InvestmentPlan', investmentPlanSchema);
