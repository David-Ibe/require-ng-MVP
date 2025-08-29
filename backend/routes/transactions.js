const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const exchangeRateService = require('../services/exchange-rates');

// Get user transactions (authenticated)
router.get('/user/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const limit = parseInt(req.query.limit || '50', 10);

    const transactions = await db('crypto_transactions')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit);

    res.json({ success: true, data: transactions });
  } catch (error) {
    console.error('Error fetching user transactions:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transactions' });
  }
});

// Sell crypto endpoint
router.post('/sell-crypto', authenticateToken, async (req, res) => {
  try {
    const { amount, currency, network, bankAccount } = req.body;
    const userId = req.user.id;

    // Validation
    if (!amount || !currency || !network || !bankAccount) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: amount, currency, network, bankAccount'
      });
    }

    // Get current exchange rates
    const rates = await exchangeRateService.getRatesCached();
    const cryptoRate = rates.crypto[currency];
    
    if (!cryptoRate) {
      return res.status(400).json({
        success: false,
        message: `Exchange rate not available for ${currency}`
      });
    }

    // Calculate expected payout in NGN
    const usdValue = amount * cryptoRate.USD;
    const ngnValue = amount * cryptoRate.NGN;
    
    // Generate a mock deposit address (in real implementation, this would be from wallet service)
    const depositAddress = generateMockAddress(currency, network);
    
    // Create transaction record
    const transaction = {
      user_id: userId,
      type: 'sell',
      currency: currency,
      network: network,
      amount: amount,
      usd_value: usdValue,
      ngn_value: ngnValue,
      status: 'pending',
      bank_account: JSON.stringify(bankAccount),
      deposit_address: depositAddress,
      created_at: new Date(),
      expires_at: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
    };

    const [transactionId] = await db('crypto_transactions').insert(transaction);

    res.json({
      success: true,
      data: {
        transactionId,
        depositAddress,
        amount,
        currency,
        network,
        expectedPayout: ngnValue,
        exchangeRate: cryptoRate.NGN,
        fees: 0, // No fees for now
        instructions: `Send ${amount} ${currency} to ${depositAddress} using ${network} network`,
        expiresAt: transaction.expires_at
      }
    });

  } catch (error) {
    console.error('Error creating sell transaction:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create sell transaction'
    });
  }
});

// Account validation endpoint
router.post('/resolve-account', authenticateToken, async (req, res) => {
  try {
    const { account_number, bank_code } = req.body;

    if (!account_number || !bank_code) {
      return res.status(400).json({
        success: false,
        message: 'Account number and bank code are required'
      });
    }

    // Mock account validation (in real implementation, this would call a bank API)
    // For now, we'll simulate a successful validation
    const mockAccountNames = [
      'John Doe',
      'Jane Smith',
      'Michael Johnson',
      'Sarah Williams',
      'David Brown',
      'Lisa Davis',
      'Robert Wilson',
      'Emily Taylor'
    ];

    const accountName = mockAccountNames[Math.floor(Math.random() * mockAccountNames.length)];

    res.json({
      success: true,
      data: {
        accountName,
        accountNumber: account_number,
        bankCode: bank_code
      }
    });

  } catch (error) {
    console.error('Error resolving account:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resolve account'
    });
  }
});

// Helper function to generate mock addresses
function generateMockAddress(currency, network) {
  const prefixes = {
    'BTC': 'bc1',
    'ETH': '0x',
    'USDT': network === 'TRC20' ? 'T' : '0x',
    'USDC': '0x',
    'BNB': '0x',
    'ADA': 'addr1',
    'SOL': ''
  };
  
  const prefix = prefixes[currency] || '0x';
  const randomPart = Math.random().toString(36).substring(2, 42);
  return prefix + randomPart;
}

module.exports = router;
