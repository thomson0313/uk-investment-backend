const mongoose = require('mongoose');

const commissionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    referrerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    level: {
        type: Number,
        enum: [1, 2, 3],
        required: true,
    },
    amount: {
        type: mongoose.Schema.Types.Decimal128,
        required: true,
    },
    type: {
        type: String,
        enum: ['deposit', 'investment'],
        default: 'deposit',
    },
    status: {
        type: String,
        enum: ['pending', 'settled'],
        default: 'pending',
    },
    settledAt: Date,
}, { timestamps: true });

module.exports = mongoose.model('Commission', commissionSchema);
