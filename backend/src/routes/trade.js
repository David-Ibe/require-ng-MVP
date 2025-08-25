const express = require('express');
const router = express.Router();

// Simulated data storage
let transactions = [];

// Initiate crypto sale
router.post('/sell-crypto', (req, res) => {
  const { userId, cryptoType, amount, bankAccount, bankCode } = req.body;
  
  if (!userId || !cryptoType || !amount || !bankAccount || !bankCode) {
    return res.status(400).json({ error: 'All fields required' });
  }
  
  // Validate minimum amount ($10 USD)
  if (amount < 10) {
    return res.status(400).json({ error: 'Minimum amount is $10 USD' });
  }
  
  // Generate unique deposit address
  const depositAddress = generateCryptoAddress(cryptoType);
  
  // Get exchange rate and calculate fees
  const exchangeRate = getExchangeRate(cryptoType);
  const transactionFee = calculateTransactionFee(amount);
  const nairaAmount = (amount * exchangeRate) - transactionFee;
  
  const transaction = {
    id: Date.now().toString(),
    userId,
    cryptoType,
    amount,
    bankAccount,
    bankCode,
    depositAddress,
    status: 'pending',
    exchangeRate,
    transactionFee,
    nairaAmount,
    createdAt: new Date()
  };
  
  transactions.push(transaction);
  
  res.json({
    message: 'Transaction initiated successfully',
    transactionId: transaction.id,
    depositAddress,
    exchangeRate,
    transactionFee,
    estimatedNairaAmount: nairaAmount
  });
});

// Get transaction status
router.get('/transaction/:transactionId', (req, res) => {
  const { transactionId } = req.params;
  
  const transaction = transactions.find(t => t.id === transactionId);
  if (!transaction) {
    return res.status(404).json({ error: 'Transaction not found' });
  }
  
  res.json({
    id: transaction.id,
    status: transaction.status,
    cryptoType: transaction.cryptoType,
    amount: transaction.amount,
    depositAddress: transaction.depositAddress,
    exchangeRate: transaction.exchangeRate,
    nairaAmount: transaction.nairaAmount,
    createdAt: transaction.createdAt,
    receivedAt: transaction.receivedAt,
    txid: transaction.txid
  });
});

// Webhook for crypto deposit confirmation
router.post('/webhook/deposit-confirmed', (req, res) => {
  const { address, amount, txid, confirmations } = req.body;
  
  const transaction = transactions.find(t => t.depositAddress === address);
  if (!transaction) {
    return res.status(404).json({ error: 'Transaction not found' });
  }
  
  if (confirmations < 3) {
    return res.json({ message: 'Waiting for more confirmations' });
  }
  
  // Update transaction status
  transaction.status = 'received';
  transaction.txid = txid;
  transaction.confirmations = confirmations;
  transaction.receivedAt = new Date();
  
  // Process Naira payout
  processNairaPayout(transaction);
  
  res.json({ message: 'Deposit confirmed and payout initiated' });
});

// Get user transactions
router.get('/user/:userId/transactions', (req, res) => {
  const { userId } = req.params;
  
  const userTransactions = transactions.filter(t => t.userId === userId);
  
  res.json(userTransactions.map(t => ({
    id: t.id,
    status: t.status,
    cryptoType: t.cryptoType,
    amount: t.amount,
    nairaAmount: t.nairaAmount,
    createdAt: t.createdAt,
    receivedAt: t.receivedAt
  })));
});

// Helper functions
function generateCryptoAddress(cryptoType) {
  const prefixes = {
    'BTC': 'bc1',
    'USDT': 'T',
    'ETH': '0x'
  };
  
  const prefix = prefixes[cryptoType] || 'T';
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `${prefix}${randomPart}${Date.now().toString(36)}`;
}

function getExchangeRate(cryptoType) {
  // Base rates (interbank rates)
  const baseRates = {
    'BTC': 45000000, // NGN per BTC
    'USDT': 1500,    // NGN per USDT
    'ETH': 3000000   // NGN per ETH
  };
  
  const baseRate = baseRates[cryptoType] || 1500;
  
  // Require Trade applies 2% spread (buy at 98% of market rate)
  const spread = 0.02; // 2% spread for arbitrage
  return baseRate * (1 - spread);
}

function calculateTransactionFee(amount) {
  // Require Trade fee: 0.75% of transaction amount
  return amount * 0.0075;
}

async function processNairaPayout(transaction) {
  try {
    console.log('Processing Naira payout:', {
      amount: transaction.nairaAmount,
      bankAccount: transaction.bankAccount,
      bankCode: transaction.bankCode
    });
    
    // Simulate payout processing
    setTimeout(() => {
      transaction.status = 'paid';
      transaction.paidAt = new Date();
      console.log(`Payout completed for transaction ${transaction.id}`);
    }, 2000);
    
  } catch (error) {
    console.error('Payout error:', error);
    transaction.status = 'payout_failed';
  }
}

module.exports = router;
