
const express = require('express');
const router = express.Router();
const { authenticateToken: auth } = require('../middleware/auth');
const logger = require('../utils/logger');
const PaymentService = require('../services/paymentService');

const paymentService = new PaymentService();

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
      createdAt: new Date()
    };

    BANK_ACCOUNTS.push(newAccount);

    res.json({
      success: true,
      message: 'Bank account added successfully',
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

// Initialize payment
router.post('/initialize', auth, async (req, res) => {
  try {
    const { amount, currency, paymentMethod, callbackUrl, metadata } = req.body;

    if (!amount || !currency || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Amount, currency, and payment method are required'
      });
    }

    // Generate unique reference
    const reference = `PAY_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Prepare payment data
    const paymentData = {
      amount,
      email: req.user.email,
      currency,
      reference,
      callbackUrl: callbackUrl || `${process.env.FRONTEND_URL}/payment/callback`,
      metadata: {
        ...metadata,
        userId: req.user.id,
        paymentMethod
      }
    };

    // Guard: Ensure provider keys exist
    if (paymentMethod?.includes('paystack') && !PAYSTACK_SECRET_KEY) {
      return res.status(503).json({ success: false, code: 'PAYMENT_CONFIG_MISSING', message: 'Paystack secret key is not configured. Set PAYSTACK_SECRET_KEY in the backend environment.' });
    }
    if (paymentMethod?.includes('flutterwave') && !FLUTTERWAVE_SECRET_KEY) {
      return res.status(503).json({ success: false, code: 'PAYMENT_CONFIG_MISSING', message: 'Flutterwave secret key is not configured. Set FLUTTERWAVE_SECRET_KEY in the backend environment.' });
    }

    let paymentResult;

    // Initialize payment based on method
    if (paymentMethod.includes('paystack')) {
      paymentResult = await paymentService.initializePaystackPayment(paymentData);
    } else if (paymentMethod.includes('flutterwave')) {
      paymentResult = await paymentService.initializeFlutterwavePayment(paymentData);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Unsupported payment method'
      });
    }

    if (paymentResult.success) {
      // Store payment record in database
      await paymentService.storePaymentRecord(paymentData, paymentResult.data);

      res.json({
        success: true,
        message: 'Payment initialized successfully',
        data: {
          reference,
          ...paymentResult.data
        }
      });
    } else {
      throw new Error('Failed to initialize payment');
    }

  } catch (error) {
    logger.error('Error initializing payment:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to initialize payment'
    });
  }
});

// Verify payment
router.post('/verify', auth, async (req, res) => {
  try {
    const { reference, paymentMethod } = req.body;

    if (!reference || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Reference and payment method are required'
      });
    }

    // Guard: Ensure provider keys exist
    if (paymentMethod?.includes('paystack') && !PAYSTACK_SECRET_KEY) {
      return res.status(503).json({ success: false, code: 'PAYMENT_CONFIG_MISSING', message: 'Paystack secret key is not configured. Set PAYSTACK_SECRET_KEY in the backend environment.' });
    }
    if (paymentMethod?.includes('flutterwave') && !FLUTTERWAVE_SECRET_KEY) {
      return res.status(503).json({ success: false, code: 'PAYMENT_CONFIG_MISSING', message: 'Flutterwave secret key is not configured. Set FLUTTERWAVE_SECRET_KEY in the backend environment.' });
    }

    let verificationResult;

    if (paymentMethod.includes('paystack')) {
      verificationResult = await paymentService.verifyPaystackPayment(reference);
    } else if (paymentMethod.includes('flutterwave')) {
      // For Flutterwave, you might need the transaction ID instead of reference
      verificationResult = await paymentService.verifyFlutterwavePayment(reference);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Unsupported payment method'
      });
    }

    if (verificationResult.success) {
      // After successful verification, record NGN ledger entry so it appears in transactions
      try {
        const userId = req.user.id;
        const amount = Number(verificationResult.data?.amount || 0);
        const metadata = verificationResult.data?.metadata || {};
        // Ensure ngn_transactions table exists and insert a completed onramp
        await paymentService.ensureNgnLedger?.(); // optional if you have helper
        await require('../config/database').db('ngn_transactions').insert({
          user_id: userId,
          type: 'fiat_onramp',
          amount: String(amount),
          fee: '0',
          source_transaction_id: reference,
          created_at: new Date(),
          status: 'completed',
          metadata: JSON.stringify(metadata)
        }).catch(() => {});
      } catch (e) {
        logger.warn('Failed to persist NGN ledger after verification:', e.message);
      }

      res.json({
        success: true,
        message: 'Payment verified successfully',
        data: verificationResult.data
      });
    } else {
      throw new Error('Payment verification failed');
    }

  } catch (error) {
    logger.error('Error verifying payment:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to verify payment'
    });
  }
});

// Paystack webhook
router.post('/webhook/paystack', async (req, res) => {
  try {
    // Verify webhook signature (you should implement this)
    // const signature = req.headers['x-paystack-signature'];
    // if (!verifyPaystackSignature(req.body, signature)) {
    //   return res.status(400).json({ error: 'Invalid signature' });
    // }

    const result = await paymentService.processWebhook(req.body, 'paystack');
    
    res.json(result);
  } catch (error) {
    logger.error('Paystack webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Flutterwave webhook
router.post('/webhook/flutterwave', async (req, res) => {
  try {
    // Verify webhook signature (you should implement this)
    // const signature = req.headers['x-flutterwave-signature'];
    // if (!verifyFlutterwaveSignature(req.body, signature)) {
    //   return res.status(400).json({ error: 'Invalid signature' });
    // }

    const result = await paymentService.processWebhook(req.body, 'flutterwave');
    
    res.json(result);
  } catch (error) {
    logger.error('Flutterwave webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Get payment status
router.get('/status/:reference', auth, async (req, res) => {
  try {
    const { reference } = req.params;
    
    const result = await paymentService.getPaymentStatus(reference);
    
    res.json(result);
  } catch (error) {
    logger.error('Error getting payment status:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get payment status'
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

module.exports = router;
