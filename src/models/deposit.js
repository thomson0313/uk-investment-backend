const mongoose = require('mongoose');

const depositSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    amount: {
        type: mongoose.Schema.Types.Decimal128,
        required: true,
    },
    currency: {
        type: String,
        default: 'USDT',
    },
    network: {
        type: String,
        enum: ['bsc', 'erc20'],
        required: true,
    },
    address: {
        type: String,
        required: true,
    },
    txHash: {
        type: String,
        unique: true,
        sparse: true,
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'failed', 'expired'],
        default: 'pending',
    },
    confirmations: {
        type: Number,
        default: 0,
    },
}, { timestamps: true });

module.exports = mongoose.model('Deposit', depositSchema);
