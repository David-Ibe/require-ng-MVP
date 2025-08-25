const express = require('express');
const router = express.Router();

// Simulated data storage
let transfers = [];

// Initiate international money transfer
router.post('/send-money', (req, res) => {
  const { 
    userId, 
    amount, 
    recipientName, 
    recipientBank, 
    recipientAccount, 
    recipientCountry,
    paymentMethod 
  } = req.body;
  
  if (!userId || !amount || !recipientName || !recipientBank || !recipientAccount || !recipientCountry) {
    return res.status(400).json({ error: 'All fields required' });
  }
  
  // Validate minimum amount ($10 USD equivalent)
  if (amount < 15000) { // Assuming 1 USD = 1500 NGN
    return res.status(400).json({ error: 'Minimum amount is ₦15,000' });
  }
  
  // Calculate fees and total
  const fee = calculateTransferFee(amount);
  const totalAmount = amount + fee;
  
  const transfer = {
    id: Date.now().toString(),
    userId,
    amount,
    fee,
    totalAmount,
    recipientName,
    recipientBank,
    recipientAccount,
    recipientCountry,
    paymentMethod,
    status: 'pending_payment',
    createdAt: new Date()
  };
  
  transfers.push(transfer);
  
  res.json({
    message: 'Transfer initiated successfully',
    transferId: transfer.id,
    amount: transfer.amount,
    fee: transfer.fee,
    totalAmount: transfer.totalAmount,
    paymentUrl: generatePaymentUrl(transfer)
  });
});

// Process payment callback
router.post('/payment/callback', (req, res) => {
  const { transferId, paymentStatus, transactionId } = req.body;
  
  const transfer = transfers.find(t => t.id === transferId);
  if (!transfer) {
    return res.status(404).json({ error: 'Transfer not found' });
  }
  
  if (paymentStatus === 'successful') {
    transfer.status = 'payment_confirmed';
    transfer.paymentTransactionId = transactionId;
    transfer.paymentConfirmedAt = new Date();
    
    // Process crypto conversion and international transfer
    processInternationalTransfer(transfer);
    
    res.json({ message: 'Payment confirmed, processing transfer' });
  } else {
    transfer.status = 'payment_failed';
    transfer.paymentError = 'Payment failed';
    
    res.json({ message: 'Payment failed' });
  }
});

// Get transfer status
router.get('/transfer/:transferId', (req, res) => {
  const { transferId } = req.params;
  
  const transfer = transfers.find(t => t.id === transferId);
  if (!transfer) {
    return res.status(404).json({ error: 'Transfer not found' });
  }
  
  res.json({
    id: transfer.id,
    status: transfer.status,
    amount: transfer.amount,
    fee: transfer.fee,
    totalAmount: transfer.totalAmount,
    recipientName: transfer.recipientName,
    recipientBank: transfer.recipientBank,
    recipientCountry: transfer.recipientCountry,
    createdAt: transfer.createdAt,
    paymentConfirmedAt: transfer.paymentConfirmedAt,
    transferCompletedAt: transfer.transferCompletedAt,
    blockchainTxId: transfer.blockchainTxId
  });
});

// Get user transfers
router.get('/user/:userId/transfers', (req, res) => {
  const { userId } = req.params;
  
  const userTransfers = transfers.filter(t => t.userId === userId);
  
  res.json(userTransfers.map(t => ({
    id: t.id,
    status: t.status,
    amount: t.amount,
    fee: t.fee,
    totalAmount: t.totalAmount,
    recipientName: t.recipientName,
    recipientCountry: t.recipientCountry,
    createdAt: t.createdAt,
    transferCompletedAt: t.transferCompletedAt
  })));
});

// Get supported countries
router.get('/countries', (req, res) => {
  const countries = [
    { code: 'US', name: 'United States', currency: 'USD' },
    { code: 'GB', name: 'United Kingdom', currency: 'GBP' },
    { code: 'CA', name: 'Canada', currency: 'CAD' },
    { code: 'AU', name: 'Australia', currency: 'AUD' },
    { code: 'DE', name: 'Germany', currency: 'EUR' },
    { code: 'FR', name: 'France', currency: 'EUR' },
    { code: 'NG', name: 'Nigeria', currency: 'NGN' },
    { code: 'GH', name: 'Ghana', currency: 'GHS' },
    { code: 'KE', name: 'Kenya', currency: 'KES' },
    { code: 'ZA', name: 'South Africa', currency: 'ZAR' }
  ];
  
  res.json(countries);
});

// Get exchange rates
router.get('/exchange-rates', (req, res) => {
  const rates = {
    'USD': 1500, // NGN per USD
    'GBP': 1900, // NGN per GBP
    'EUR': 1650, // NGN per EUR
    'CAD': 1100, // NGN per CAD
    'AUD': 1000, // NGN per AUD
    'GHS': 120,  // NGN per GHS
    'KES': 10,   // NGN per KES
    'ZAR': 80    // NGN per ZAR
  };
  
  res.json(rates);
});

// Helper functions
function calculateTransferFee(amount) {
  // Require Pay fee structure: 1.5% of amount, minimum ₦750, maximum ₦7500
  const fee = amount * 0.015;
  return Math.min(Math.max(fee, 750), 7500);
}

function calculateExchangeRateMarkup(baseRate, currency) {
  // Add 2-3% markup to interbank rates for profit
  const markup = 0.025; // 2.5% markup
  return baseRate * (1 + markup);
}

function generatePaymentUrl(transfer) {
  // Simulate payment gateway URL generation
  return `https://paystack.com/pay/require-ng-${transfer.id}`;
}

async function processInternationalTransfer(transfer) {
  try {
    console.log('Processing international transfer:', {
      transferId: transfer.id,
      amount: transfer.amount,
      recipientCountry: transfer.recipientCountry
    });
    
    // Simulate crypto conversion and blockchain transfer
    setTimeout(() => {
      transfer.status = 'completed';
      transfer.transferCompletedAt = new Date();
      transfer.blockchainTxId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      
      console.log(`International transfer completed: ${transfer.blockchainTxId}`);
    }, 3000);
    
  } catch (error) {
    console.error('International transfer error:', error);
    transfer.status = 'failed';
    transfer.error = error.message;
  }
}

module.exports = router;
