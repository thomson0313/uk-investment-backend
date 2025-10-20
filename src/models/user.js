const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user',
    },
    balance: {
        type: mongoose.Schema.Types.Decimal128,
        default: 0,
    },
    referralCode: {
        type: String,
        unique: true,
    },
    referredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    referralEarnings: [{
        level: Number, // 1,2,3
        amount: Number,
        date: { type: Date, default: Date.now },
    }],
    investmentEarnings: [{
        investmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investment' },
        amount: Number,
        date: { type: Date, default: Date.now },
    }],
    status: {
        type: String,
        enum: ['active', 'blocked'],
        default: 'active',
    },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);