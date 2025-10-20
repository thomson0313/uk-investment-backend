const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/user');
const Deposit = require('./src/models/deposit');
const Commission = require('./src/models/commission');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI);

const migrate = async () => {
  // Migrate User balances
  const users = await User.find({});
  for (const user of users) {
    if (!(user.balance instanceof mongoose.Types.Decimal128)) {
      user.balance = new mongoose.Types.Decimal128(user.balance.toString());
      await user.save();
    }
  }
  console.log(`Migrated ${users.length} user balances`);

  // Migrate Deposit amounts
  const deposits = await Deposit.find({});
  for (const deposit of deposits) {
    if (!(deposit.amount instanceof mongoose.Types.Decimal128)) {
      deposit.amount = new mongoose.Types.Decimal128(deposit.amount.toString());
      await deposit.save();
    }
  }
  console.log(`Migrated ${deposits.length} deposit amounts`);

  // Migrate Commission amounts
  const commissions = await Commission.find({});
  for (const commission of commissions) {
    if (!(commission.amount instanceof mongoose.Types.Decimal128)) {
      commission.amount = new mongoose.Types.Decimal128(commission.amount.toString());
      await commission.save();
    }
  }
  console.log(`Migrated ${commissions.length} commission amounts`);

  mongoose.disconnect();
};

migrate().catch(console.error);
