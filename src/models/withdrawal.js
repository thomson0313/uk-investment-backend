const mongoose = require('mongoose');

const withdrawalSchema = new mongoose.Schema({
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
        enum: ['bsc', 'erc20', 'trc20'],
        required: true,
    },
    address: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'completed'],
        default: 'pending',
    },
}, { timestamps: true });

module.exports = mongoose.model('Withdrawal', withdrawalSchema);
