const mongoose = require('mongoose');

const configSchema = new mongoose.Schema({
    commissionRates: {
        level1: { type: Number, default: 0.05 }, // 10%
        level2: { type: Number, default: 0.03 }, // 5%
        level3: { type: Number, default: 0.01 }, // 2%
    },
    fbPixelId: {
        type: String,
        default: '',
    },
    depositMin: {
        type: mongoose.Schema.Types.Decimal128,
        default: 0.1, // min USDT
    },
    depositMax: {
        type: mongoose.Schema.Types.Decimal128,
        default: 1000, // max USDT
    },
    networks: {
        type: [String],
        default: ['ERC20', 'BEP20', 'TRC20'],
    },
    confirmationsRequired: {
        type: Number,
        default: 12,
    },
    lastBlockBSC: {
        type: Number,
        default: 0,
    },
    lastBlockERC20: {
        type: Number,
        default: 0,
    },
    depositAddressBSC: {
        type: String,
        default: '',
    },
    depositAddressERC20: {
        type: String,
        default: '',
    },
    depositAddressTRC20: {
        type: String,
        default: '',
    },
}, { timestamps: true });

module.exports = mongoose.model('Config', configSchema);
