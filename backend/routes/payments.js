const express = require('express');
const router = express.Router();
const { authenticateToken: auth } = require('../middleware/auth');
const logger = require('../utils/logger');
const axios = require('axios');

// Payment processor configurations
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const FLUTTERWAVE_SECRET_KEY = process.env.FLUTTERWAVE_SECRET_KEY;
const PAYSTACK_BASE_URL = 'https://api.paystack.co';
const FLUTTERWAVE_BASE_URL = 'https://api.flutterwave.com/v3';

// Mock payment methods (in production, this would come from a database)
const PAYMENT_METHODS = [
  {
    id: 'card_paystack',
    type: 'card',
    name: 'Credit/Debit Card (Paystack)',
    icon: '💳',
    minAmount: 1000,
    maxAmount: 1000000,
    fee: 150,
    processingTime: '5-15 minutes'
  },
  {
    id: 'bank_transfer_paystack',
    type: 'bank_transfer',
    name: 'Bank Transfer (Paystack)',
    icon: '🏦',
    minAmount: 1000,
    maxAmount: 10000000,
    fee: 50,
    processingTime: '1-3 hours'
  },
  {
    id: 'card_flutterwave',
    type: 'card',
    name: 'Credit/Debit Card (Flutterwave)',
    icon: '💳',
    minAmount: 1000,
    maxAmount: 1000000,
    fee: 150,
    processingTime: '5-15 minutes'
  }
];

// Mock bank accounts (in production, this would come from a database)
let BANK_ACCOUNTS = [];

// Get available payment methods
router.get('/methods', async (req, res) => {
  try {
    res.json({
      success: true,
      data: PAYMENT_METHODS
    });
  } catch (error) {
    logger.error('Error fetching payment methods:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment methods'
    });
  }
});

// Get user's bank accounts
router.get('/bank-accounts', auth, async (req, res) => {
  try {
    const userBankAccounts = BANK_ACCOUNTS.filter(account => account.userId === req.user.id);
    res.json({
      success: true,
      data: userBankAccounts
    });
  } catch (error) {
    logger.error('Error fetching bank accounts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bank accounts'
    });
  }
});

// Add new bank account
router.post('/bank-accounts', auth, async (req, res) => {
  try {
    const { accountNumber, accountName, bankCode, bankName } = req.body;

    if (!accountNumber || !accountName || !bankCode || !bankName) {
      return res.status(400).json({
        success: false,
        message: 'All bank account details are required'
      });
    }

    const newAccount = {
      id: `bank_${Date.now()}`,
      userId: req.user.id,
      accountNumber,
      accountName,
      bankCode,
      bankName,
      isVerified: true, // In production, this would be verified via API
      createdAt: new Date()
    };

    BANK_ACCOUNTS.push(newAccount);

    res.json({
      success: true,
      data: newAccount
    });
  } catch (error) {
    logger.error('Error adding bank account:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add bank account'
    });
  }
});

// Verify bank account (using Paystack API)
router.post('/verify-account', async (req, res) => {
  try {
    const { accountNumber, bankCode } = req.body;

    if (!accountNumber || !bankCode) {
      return res.status(400).json({
        success: false,
        message: 'Account number and bank code are required'
      });
    }

    // In production, this would call Paystack's account verification API
    // For now, we'll mock the response
    const mockVerification = {
      accountName: 'John Doe',
      accountNumber,
      bankCode
    };

    res.json({
      success: true,
      data: mockVerification
    });
  } catch (error) {
    logger.error('Error verifying bank account:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify bank account'
    });
  }
});

// Initiate NGN to USDT conversion (Fiat On-Ramp)
router.post('/fiat-onramp', auth, async (req, res) => {
  try {
    const { amount, paymentMethod, recipientAddress, recipientNetwork, userEmail, userPhone } = req.body;

    if (!amount || !paymentMethod || !recipientAddress || !recipientNetwork || !userEmail) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }

    // Validate amount
    const minAmount = 1000; // ₦1,000 minimum
    const maxAmount = 10000000; // ₦10,000,000 maximum

    if (amount < minAmount || amount > maxAmount) {
      return res.status(400).json({
        success: false,
        message: `Amount must be between ₦${minAmount.toLocaleString()} and ₦${maxAmount.toLocaleString()}`
      });
    }

    // Calculate USDT amount (using current exchange rate)
    const exchangeRate = 1600; // ₦1,600 per USDT
    const usdtAmount = amount / exchangeRate;

    // Create payment reference
    const reference = `ONRAMP_${Date.now()}_${req.user.id}`;

    let paymentData;

    if (paymentMethod.includes('paystack')) {
      // Initialize Paystack payment
      paymentData = await initializePaystackPayment({
        amount: amount * 100, // Paystack expects amount in kobo
        email: userEmail,
        reference,
        callback_url: `${process.env.FRONTEND_URL}/payment/callback`,
        metadata: {
          type: 'fiat_onramp',
          userId: req.user.id,
          recipientAddress,
          recipientNetwork,
          usdtAmount
        }
      });
    } else if (paymentMethod.includes('flutterwave')) {
      // Initialize Flutterwave payment
      paymentData = await initializeFlutterwavePayment({
        amount,
        email: userEmail,
        reference,
        redirect_url: `${process.env.FRONTEND_URL}/payment/callback`,
        meta: {
          type: 'fiat_onramp',
          userId: req.user.id,
          recipientAddress,
          recipientNetwork,
          usdtAmount
        }
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method'
      });
    }

    // Store transaction in database (in production)
    const transaction = {
      id: reference,
      userId: req.user.id,
      type: 'fiat_onramp',
      status: 'pending',
      ngnAmount: amount,
      usdtAmount,
      recipientAddress,
      recipientNetwork,
      paymentMethod,
      reference,
      createdAt: new Date()
    };

    // In production, save to database
    // await db('transactions').insert(transaction);

    res.json({
      success: true,
      data: {
        reference,
        authorizationUrl: paymentData.authorization_url,
        accessCode: paymentData.access_code
      },
      message: 'Payment initiated successfully'
    });

  } catch (error) {
    logger.error('Error initiating fiat on-ramp:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate payment'
    });
  }
});

// Initiate USDT to NGN conversion (Fiat Off-Ramp)
router.post('/fiat-offramp', auth, async (req, res) => {
  try {
    const { usdtAmount, usdtNetwork, bankAccountId, userEmail } = req.body;

    if (!usdtAmount || !usdtNetwork || !bankAccountId || !userEmail) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }

    // Validate USDT amount
    const minUsdtAmount = 1; // 1 USDT minimum
    const maxUsdtAmount = 10000; // 10,000 USDT maximum

    if (usdtAmount < minUsdtAmount || usdtAmount > maxUsdtAmount) {
      return res.status(400).json({
        success: false,
        message: `USDT amount must be between ${minUsdtAmount} and ${maxUsdtAmount}`
      });
    }

    // Find bank account
    const bankAccount = BANK_ACCOUNTS.find(acc => acc.id === bankAccountId && acc.userId === req.user.id);
    if (!bankAccount) {
      return res.status(400).json({
        success: false,
        message: 'Invalid bank account'
      });
    }

    // Calculate NGN amount
    const exchangeRate = 1600; // ₦1,600 per USDT
    const ngnAmount = usdtAmount * exchangeRate;

    // Create withdrawal reference
    const reference = `OFFRAMP_${Date.now()}_${req.user.id}`;

    // In production, this would:
    // 1. Verify user has sufficient USDT balance
    // 2. Lock the USDT amount
    // 3. Initiate bank transfer via Paystack/Flutterwave
    // 4. Update transaction status

    const transaction = {
      id: reference,
      userId: req.user.id,
      type: 'fiat_offramp',
      status: 'pending',
      usdtAmount,
      ngnAmount,
      usdtNetwork,
      bankAccountId,
      reference,
      createdAt: new Date()
    };

    // In production, save to database
    // await db('transactions').insert(transaction);

    // Mock bank transfer initiation
    const transferData = await initiateBankTransfer({
      amount: ngnAmount,
      accountNumber: bankAccount.accountNumber,
      accountName: bankAccount.accountName,
      bankCode: bankAccount.bankCode,
      reference,
      narration: `USDT to NGN conversion - ${usdtAmount} USDT`
    });

    res.json({
      success: true,
      data: {
        reference,
        transferId: transferData.id,
        status: 'pending'
      },
      message: 'Withdrawal initiated successfully'
    });

  } catch (error) {
    logger.error('Error initiating fiat off-ramp:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate withdrawal'
    });
  }
});

// Verify payment status
router.get('/verify/:reference', auth, async (req, res) => {
  try {
    const { reference } = req.params;

    // In production, this would check the payment status from Paystack/Flutterwave
    // and update the transaction status accordingly

    const mockStatus = {
      reference,
      status: 'success', // or 'pending', 'failed'
      amount: 100000, // in kobo
      currency: 'NGN',
      gateway_response: 'Approved'
    };

    res.json({
      success: true,
      data: mockStatus
    });

  } catch (error) {
    logger.error('Error verifying payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify payment'
    });
  }
});

// Get exchange rates for fiat conversions
router.get('/exchange-rates', async (req, res) => {
  try {
    // In production, this would fetch real-time rates from an exchange rate API
    const rates = {
      usdt_ngn: 1600, // ₦1,600 per USDT
      ngn_usdt: 1/1600 // 1 USDT = ₦1,600
    };

    res.json({
      success: true,
      data: rates
    });

  } catch (error) {
    logger.error('Error fetching exchange rates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exchange rates'
    });
  }
});

// Get transaction history
router.get('/transactions', auth, async (req, res) => {
  try {
    // In production, this would fetch from database
    const mockTransactions = [
      {
        id: 'ONRAMP_1234567890_1',
        type: 'fiat_onramp',
        status: 'completed',
        ngnAmount: 100000,
        usdtAmount: 62.5,
        recipientAddress: '0x123...',
        recipientNetwork: 'ethereum',
        paymentMethod: 'card_paystack',
        createdAt: new Date(Date.now() - 86400000) // 1 day ago
      },
      {
        id: 'OFFRAMP_1234567891_1',
        type: 'fiat_offramp',
        status: 'pending',
        usdtAmount: 50,
        ngnAmount: 80000,
        usdtNetwork: 'ethereum',
        bankAccountId: 'bank_123',
        createdAt: new Date()
      }
    ];

    res.json({
      success: true,
      data: mockTransactions
    });

  } catch (error) {
    logger.error('Error fetching transaction history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction history'
    });
  }
});

// Helper functions
async function initializePaystackPayment(paymentData) {
  try {
    const response = await axios.post(`${PAYSTACK_BASE_URL}/transaction/initialize`, paymentData, {
      headers: {
        'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data.data;
  } catch (error) {
    logger.error('Paystack payment initialization error:', error);
    throw new Error('Failed to initialize Paystack payment');
  }
}

async function initializeFlutterwavePayment(paymentData) {
  try {
    const response = await axios.post(`${FLUTTERWAVE_BASE_URL}/payments`, paymentData, {
      headers: {
        'Authorization': `Bearer ${FLUTTERWAVE_SECRET_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data.data;
  } catch (error) {
    logger.error('Flutterwave payment initialization error:', error);
    throw new Error('Failed to initialize Flutterwave payment');
  }
}

async function initiateBankTransfer(transferData) {
  try {
    // In production, this would call Paystack's transfer API
    const mockTransfer = {
      id: `transfer_${Date.now()}`,
      status: 'pending',
      reference: transferData.reference
    };

    return mockTransfer;
  } catch (error) {
    logger.error('Bank transfer initiation error:', error);
    throw new Error('Failed to initiate bank transfer');
  }
}

module.exports = router;
