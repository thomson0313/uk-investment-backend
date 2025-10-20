const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema({
    _id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    mnemonic: String,
    BEP20: {
        address: String,
        privateKey: String,
    },
    ERC20: {
        address: String,
        privateKey: String,
    },
    tokens: {
        USDT_BEP20: { contract: String },
        USDT_ERC20: { contract: String },
    },
    lastBlockBSC: { type: Number, default: 0 },
    lastBlockERC20: { type: Number, default: 0 },
    version: String,
}, { timestamps: true });

module.exports = mongoose.model('Wallet', walletSchema);
