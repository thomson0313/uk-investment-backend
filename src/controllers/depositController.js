const mongoose = require('mongoose');
const { Deposit, Commission, Config, User, Wallet, Transaction } = require('../models');
const axios = require('axios');

const USDT_BEP20 = "0x55d398326f99059ff775485246999027b3197955";
const USDT_ERC20 = "0xdAC17F958D2ee523a2206206994597C13D831ec7";

// Same wallet address for all users - now from config

const requestDeposit = async (req, res) => {
    try {
        const userId = req.user.id;
        const { amount, network } = req.body;

        if (!['bsc', 'erc20', 'trc20'].includes(network)) {
            return res.status(400).json({ message: 'Invalid network' });
        }

        const config = await Config.findOne() || new Config();
        if (amount < config.depositMin && amount > config.depositMax) {
            return res.status(400).json({ message: `Minimum deposit is ${config.depositMin} USDT` });
        }

        const address = network === 'bsc' ? config.depositAddressBSC : network === 'erc20' ? config.depositAddressERC20 : config.depositAddressTRC20;

        const deposit = new Deposit({
            userId,
            amount,
            network,
            status: 'pending',
            address
        });
        await deposit.save();

        // Start polling
        // pollForDeposit(deposit._id, address, network, amount, userId); // Commented out for manual deposits

        res.status(201).json({ message: 'Deposit address ready', depositId: deposit._id, address });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getDeposits = async (req, res) => {
    try {
        const userId = req.user.id;
        const deposits = await Deposit.find({ userId });
        res.status(200).json(deposits);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const triggerCommissions = async (userId, amount) => {
    const config = await Config.findOne() || new Config();
    let currentUser = await User.findById(userId);
    let level = 1;

    while (currentUser.referredBy && level <= 3) {
        const referrer = await User.findById(currentUser.referredBy);
        if (!referrer) break;

        const rate = config.commissionRates[`level${level}`];
        const commissionAmount = amount * rate;

        await Commission.create({
            userId: currentUser._id,
            referrerId: referrer._id,
            level,
            amount: commissionAmount,
            type: 'deposit',
            status: 'settled',
            settledAt: new Date(),
        });

        // Update referrer earnings and balance
        referrer.referralEarnings.push({ level, amount: commissionAmount });
        referrer.balance = new mongoose.Types.Decimal128((parseFloat(referrer.balance.toString()) + commissionAmount).toString());
        await referrer.save();

        // Create transaction for commission
        await Transaction.create({
            userId: referrer._id,
            type: 'commission',
            amount: commissionAmount,
            description: `Commission from level ${level} referral`,
        });

        currentUser = referrer;
        level++;
    }
};

/*
const pollForDeposit = async (depositId, address, network, amount, userId) => {
    const startTime = Date.now();
    const pollInterval = setInterval(async () => {
        if (Date.now() - startTime > 10 * 60 * 1000) {
            clearInterval(pollInterval);
            // Update deposit to expired if still pending
            await Deposit.findByIdAndUpdate(depositId, { status: 'expired' });
            return;
        }
        try {
            const wallet = await Wallet.findById(userId);
            let lastBlock = network === 'bsc' ? wallet.lastBlockBSC : wallet.lastBlockERC20;
            let txs = [];
            if (network === 'bsc') {
                txs = await fetchTokenTxs('https://api.etherscan.io/v2/api?chainid=56   ', address, USDT_BEP20, process.env.ETH_V2_API, lastBlock + 1);
            } else if (network === 'erc20') {
                txs = await fetchTokenTxs('https://api.etherscan.io/v2/api?chainid=1', address, USDT_ERC20, process.env.ETH_V2_API, lastBlock + 1);
            }
            // Find tx with value within +-2% of amount
            const matchingTx = txs.find(tx => {
                const txAmount = parseFloat(tx.value) / 10**18;
                return txAmount >= amount * 0.98 && txAmount <= amount * 1.02;
            });
            if (matchingTx) {
                clearInterval(pollInterval);
                // Update deposit
                const deposit = await Deposit.findById(depositId);
                if (!deposit) {
                    console.log('Deposit not found for ID:', depositId);
                    return;
                }
                deposit.txHash = matchingTx.hash;
                deposit.status = 'confirmed';
                deposit.amount = parseFloat(matchingTx.value) / 10**16;
                await deposit.save();
                // Create transaction
                await Transaction.create({
                    userId,
                    type: 'deposit',
                    amount: deposit.amount,
                    description: `Deposit confirmed via ${network}`,
                });
                // Add to balance
                await User.findByIdAndUpdate(userId, { $inc: { balance: deposit.amount } });
                // Trigger commissions
                await triggerCommissions(userId, deposit.amount);
                // Update lastBlock
                const maxBlock = Math.max(...txs.map(tx => parseInt(tx.blockNumber)), lastBlock);
                if (network === 'bsc') {
                    wallet.lastBlockBSC = maxBlock;
                } else {
                    wallet.lastBlockERC20 = maxBlock;
                }
                await wallet.save();
            } else {
                // Update lastBlock even if no match
                const maxBlock = txs.length > 0 ? Math.max(...txs.map(tx => parseInt(tx.blockNumber))) : lastBlock;
                if (network === 'bsc') {
                    wallet.lastBlockBSC = maxBlock;
                } else {
                    wallet.lastBlockERC20 = maxBlock;
                }
                await wallet.save();
            }
        } catch (err) {
            console.error('Polling error:', err);
        }
    }, 3000); // every 30 sec
};
*/

/*
const fetchTokenTxs = async (apiUrl, address, contract, apiKey, startblock) => {
    const params = {
        module: 'account',
        action: 'tokentx',
        "contractaddress": contract,
        address,
        startblock :startblock +1 ,
        endblock: 99999999,
        sort: 'asc',
        apikey: apiKey
    };
    const res = await axios.get(apiUrl, { params });
    if (res.data.status === '1') {
        return res.data.result;
    }
    return [];
};
*/

module.exports = { requestDeposit, getDeposits };
