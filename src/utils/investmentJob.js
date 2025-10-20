const mongoose = require('mongoose');
const { Investment, User, Transaction } = require('../models');

const runDailyInvestmentInterest = () => {
    setInterval(async () => {
        try {
            const now = new Date();
            const investments = await Investment.find({ status: 'active' }).populate('planId');
            for (const investment of investments) {
                const plan = investment.planId;
                if (!plan) {
                    console.error(`Investment ${investment._id} has invalid or missing planId`);
                    continue;
                }
                const timeSinceLast = now - investment.lastAccrual;
                const oneDay = 24 * 60 * 60 * 1000;

                if (timeSinceLast >= oneDay) {
                    const daysElapsed = Math.floor(timeSinceLast / oneDay);
                    const dailyInterest = parseFloat(investment.amount.toString()) * plan.interestRate * daysElapsed;

                    // Add to totalInterest
                    investment.totalInterest = new mongoose.Types.Decimal128((parseFloat(investment.totalInterest.toString()) + dailyInterest).toString());

                    // Add to user balance
                    const user = await User.findById(investment.userId);
                    user.balance = new mongoose.Types.Decimal128((parseFloat(user.balance.toString()) + dailyInterest).toString());

                    // Add to investmentEarnings
                    user.investmentEarnings.push({ investmentId: investment._id, amount: dailyInterest });

                    await user.save();

                    // Create transaction for profit
                    const transactionProfit = new Transaction({
                        userId: investment.userId,
                        type: 'profit',
                        amount: dailyInterest,
                        description: `Profit from investment`,
                    });
                    await transactionProfit.save();

                    investment.lastAccrual = new Date(investment.lastAccrual.getTime() + daysElapsed * oneDay);
                }

                // Check if endDate passed
                if (now >= investment.endDate) {
                    investment.status = 'completed';
                    // Return the principal
                    const user = await User.findById(investment.userId);
                    user.balance = new mongoose.Types.Decimal128((parseFloat(user.balance.toString()) + parseFloat(investment.amount.toString())).toString());
                    await user.save();

                    // Create transaction for principal return
                    const transactionCredit = new Transaction({
                        userId: investment.userId,
                        type: 'investment_credit',
                        amount: parseFloat(investment.amount.toString()),
                        description: `Principal return from investment`,
                    });
                    await transactionCredit.save();
                }

                await investment.save();
            }

            console.log('Investment interest checked');
        } catch (error) {
            console.error('Investment interest job error:', error);
        }
    }, 45 * 1000); // every 45 seconds
};

module.exports = { runDailyInvestmentInterest };
