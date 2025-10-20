const { ethers } = require("ethers");
const { Wallet } = require('../models');

class MultiChainWallet {
  constructor() {
    this.tokenContracts = {
      USDT_BEP20: "0x55d398326f99059ff775485246999027b3197955",
      USDT_ERC20: '0xdac17f958d2ee523a2206206994597c13d831ec7', 
    };
  }

  async generateWallet(userId) {
    let existingWallet = await Wallet.findOne({ _id: userId });
    if (existingWallet) {
      console.log(`Wallet for user ${userId} already exists`);
      return existingWallet;
    }

    // Create a single EVM wallet for both BEP20 and POL
    const evmWallet = ethers.Wallet.createRandom();

    // Structure wallet data
    const walletData = {
      _id: userId, // userId
      mnemonic: evmWallet.mnemonic?.phrase || null,
      BEP20: {
        address: evmWallet.address,
        privateKey: evmWallet.privateKey,
      },
      ERC20: {
        address: evmWallet.address,
        privateKey: evmWallet.privateKey,
      },
      tokens: {
        USDT_BEP20: {
          contract: this.tokenContracts.USDT_BEP20,
        },
        USDT_ERC20: {
          contract: this.tokenContracts.USDT_ERC20,
        },
      },
      version: "1.0",
    };

    // Save to MongoDB
    const newWallet = new Wallet(walletData);
    await newWallet.save();

    console.log(`Wallet for user ${userId} created`);
    return newWallet;
  }
}

module.exports = MultiChainWallet;
