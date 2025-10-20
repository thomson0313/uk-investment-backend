const mongoose = require('mongoose');

const clickSchema = new mongoose.Schema({
    referralCode: {
        type: String,
        required: true,
    },
    ip: String,
    userAgent: String,
    converted: {
        type: Boolean,
        default: false,
    },
}, { timestamps: true });

module.exports = mongoose.model('Click', clickSchema);
