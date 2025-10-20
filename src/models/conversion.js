const mongoose = require('mongoose');

const conversionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    referrerCode: {
        type: String,
        required: true,
    },
    type: {
        type: String,
        enum: ['signup', 'deposit', 'investment'],
        required: true,
    },
    value: {
        type: Number,
        default: 0, // amount for deposit/investment
    },
}, { timestamps: true });

module.exports = mongoose.model('Conversion', conversionSchema);
