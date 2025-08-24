/**
 * REQUIRE.NG MAIN API ROUTES
 * 
 * Core API endpoints for the two main services:
 * 1. Cross-Border Payments
 * 2. Crypto-to-Fiat Conversion (Instant Payout)
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const TransactionEngine = require('../core/TransactionEngine');
const { authenticateToken, requireVerification } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();
const transactionEngine = new TransactionEngine();

/**
 * SERVICE 1: CROSS-BORDER PAYMENT INITIATION
 * 
 * Endpoint: POST /api/requireng/cross-border-payment
 * 
 * Flow: User Funds NGN → Buy USDT → Blockchain Transfer → Sell USDT → Recipient Payout
 */
router.post('/cross-border-payment', authenticateToken, requireVerification, [
  body('amount').isFloat({ min: 10 }).withMessage('Minimum transfer amount is $10'),
  body('currency').equals('NGN').withMessage('Only NGN payments supported'),
  body('paymentMethod').isIn(['card', 'bank_transfer', 'ussd']).withMessage('Invalid payment method'),
  body('recipient.name').notEmpty().withMessage('Recipient name is required'),
  body('recipient.bankAccount').notEmpty().withMessage('Recipient bank account is required'),
  body('recipient.bankCode').notEmpty().withMessage('Recipient bank code is required'),
  body('recipient.country').isLength({ min: 2, max: 3 }).withMessage('Valid country code required'),
  body('recipient.currency').isIn(['USD', 'GBP', 'EUR', 'CAD', 'AUD']).withMessage('Unsupported recipient currency'),
  body('recipient.email').optional().isEmail().withMessage('Valid email required'),
  body('recipient.phone').optional().isMobilePhone().withMessage('Valid phone number required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      amount,
      currency,
      paymentMethod,
      recipient
    } = req.body;

    logger.info('Cross-border payment initiated', {
      userId: req.user.id,
      amount,
      currency,
      recipientCountry: recipient.country,
      recipientCurrency: recipient.currency
    });

    // Calculate exchange rates and fees
    const exchangeCalculation = await transactionEngine.calculateCrossBorderFees({
      amount,
      fromCurrency: currency,
      toCurrency: recipient.currency,
      recipientCountry: recipient.country
    });

    if (!exchangeCalculation.success) {
      return res.status(400).json({
        success: false,
        error: 'Unable to calculate exchange rates',
        details: exchangeCalculation.error
      });
    }

    // Process the cross-border payment
    const paymentResult = await transactionEngine.processCrossBorderPayment({
      userId: req.user.id,
      amount,
      currency,
      paymentMethod,
      recipient: {
        ...recipient,
        expectedAmount: exchangeCalculation.recipientAmount
      },
      recipientCountry: recipient.country,
      fees: exchangeCalculation.fees
    });

    if (paymentResult.success) {
      res.status(201).json({
        success: true,
        data: {
          transactionId: paymentResult.transactionId,
          status: 'initiated',
          paymentUrl: paymentResult.paymentUrl,
          exchangeRate: exchangeCalculation.exchangeRate,
          fees: exchangeCalculation.fees,
          recipientAmount: exchangeCalculation.recipientAmount,
          estimatedDeliveryTime: '2-5 minutes'
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: paymentResult.error
      });
    }

  } catch (error) {
    logger.error('Cross-border payment initiation failed', {
      userId: req.user.id,
      error: error.message,
      stack: error.stack
    });

    res.status(500).json({
      success: false,
      error: 'Payment initiation failed'
    });
  }
});

/**
 * SERVICE 2: CRYPTO SALE INITIATION (INSTANT PAYOUT)
 * 
 * Endpoint: POST /api/requireng/sell-crypto
 * 
 * Flow: Generate Address → User Sends Crypto → Monitor → Sell → Instant NGN Payout
 */
router.post('/sell-crypto', [
  body('amount').isFloat({ min: 1 }).withMessage('Minimum crypto amount is 1'),
  body('currency').isIn(['USDT', 'BTC', 'USDC']).withMessage('Supported currencies: USDT, BTC, USDC'),
  body('network').isIn(['TRC20', 'ERC20', 'BTC']).withMessage('Supported networks: TRC20, ERC20, BTC'),
  body('bankAccount.accountName').notEmpty().withMessage('Account name is required'),
  body('bankAccount.accountNumber').isLength({ min: 10, max: 10 }).withMessage('Valid account number required'),
  body('bankAccount.bankCode').notEmpty().withMessage('Bank code is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      amount,
      currency,
      network,
      bankAccount
    } = req.body;

    logger.info('Crypto sale initiated', {
      userId: req.user?.id || 'dev-user',
      amount,
      currency,
      network,
      bankCode: bankAccount.bankCode
    });

    // Development mode: Return mock response for testing
    if (process.env.NODE_ENV === 'development') {
      const mockDepositAddresses = {
        'USDT-TRC20': 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
        'USDT-ERC20': '0xdAC17F958D2ee523a2206206994597C13D831ec7',
        'BTC-BTC': 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh'
      };
      
      const depositAddress = mockDepositAddresses[`${currency}-${network}`] || 'mock-address-for-testing';
      const exchangeRate = currency === 'USDT' ? 1500 : currency === 'BTC' ? 75000000 : 1500;
      const payoutAmount = amount * exchangeRate;
      
      logger.info('Development mode: Mock crypto sale response', { 
        amount, 
        currency, 
        network, 
        payoutAmount,
        depositAddress 
      });
      
      return res.status(201).json({
        success: true,
        data: {
          transactionId: `mock-tx-${Date.now()}`,
          depositAddress: depositAddress,
          status: 'awaiting_deposit',
          expectedPayout: payoutAmount,
          exchangeRate: exchangeRate,
          fees: 0,
          network,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
          instructions: {
            message: `Send exactly ${amount} ${currency} to the address below`,
            network: network,
            address: depositAddress,
            amount: amount,
            currency: currency,
            warning: 'Only send the exact amount specified. Do not send from exchange wallets.'
          }
        }
      });
    }

    // In development mode, skip TransactionEngine calls and return mock response
    if (process.env.NODE_ENV === 'development') {
      // Mock successful response
      res.status(201).json({
        success: true,
        data: {
          transactionId: `mock-tx-${Date.now()}`,
          depositAddress: depositAddress,
          status: 'awaiting_deposit',
          expectedPayout: payoutAmount,
          exchangeRate: exchangeRate,
          fees: 0,
          network,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
          instructions: {
            message: `Send exactly ${amount} ${currency} to the address below`,
            network: network,
            address: depositAddress,
            amount: amount,
            currency: currency,
            warning: 'Only send the exact amount specified. Do not send from exchange wallets.'
          }
        }
      });
      return;
    }

    // Production mode - use TransactionEngine
    try {
      // Validate bank account
      const accountValidation = await transactionEngine.validateBankAccount(bankAccount);
      if (!accountValidation.success) {
        return res.status(400).json({
          success: false,
          error: 'Invalid bank account details',
          details: accountValidation.error
        });
      }

      // Calculate payout amount and fees
      const payoutCalculation = await transactionEngine.calculateCryptoSalePayout({
        amount,
        currency,
        network,
        targetCurrency: 'NGN'
      });

      if (!payoutCalculation.success) {
        return res.status(400).json({
          success: false,
          error: 'Unable to calculate payout amount',
          details: payoutCalculation.error
        });
      }

      // Process the crypto sale
      const saleResult = await transactionEngine.processCryptoSale({
        userId: req.user?.id || 'dev-user',
        amount,
        currency,
        network,
        bankAccount: {
          ...bankAccount,
          accountName: accountValidation.accountName
        },
        expectedPayout: payoutCalculation.payoutAmount
      });

      if (saleResult.success) {
        res.status(201).json({
          success: true,
          data: {
            transactionId: saleResult.transactionId,
            depositAddress: saleResult.depositAddress,
            status: 'awaiting_deposit',
            expectedPayout: payoutCalculation.payoutAmount,
            exchangeRate: payoutCalculation.exchangeRate,
            fees: payoutCalculation.fees,
            network,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
            instructions: {
              message: `Send exactly ${amount} ${currency} to the address below`,
              network: network,
              address: saleResult.depositAddress,
              amount: amount,
              currency: currency,
              warning: 'Only send the exact amount specified. Do not send from exchange wallets.'
            }
          }
        });
      } else {
        res.status(400).json({
          success: false,
          error: saleResult.error
        });
      }
    } catch (error) {
      logger.error('TransactionEngine error:', error);
      res.status(500).json({
        success: false,
        error: 'Transaction processing failed'
      });
    }

  } catch (error) {
    logger.error('Crypto sale initiation failed', {
      userId: req.user.id,
      error: error.message,
      stack: error.stack
    });

    res.status(500).json({
      success: false,
      error: 'Crypto sale initiation failed'
    });
  }
});

/**
 * GET TRANSACTION STATUS
 * 
 * Endpoint: GET /api/requireng/transaction/:transactionId
 */
router.get('/transaction/:transactionId', authenticateToken, async (req, res) => {
  try {
    const { transactionId } = req.params;

    const transaction = await transactionEngine.getTransactionStatus({
      transactionId,
      userId: req.user.id
    });

    if (!transaction.success) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }

    res.json({
      success: true,
      data: transaction.data
    });

  } catch (error) {
    logger.error('Transaction status fetch failed', {
      transactionId: req.params.transactionId,
      userId: req.user.id,
      error: error.message
    });

    res.status(500).json({
      success: false,
      error: 'Failed to fetch transaction status'
    });
  }
});

/**
 * GET USER TRANSACTION HISTORY
 * 
 * Endpoint: GET /api/requireng/transactions
 */
router.get('/transactions', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, type = null, status = null } = req.query;

    const transactions = await transactionEngine.getUserTransactions({
      userId: req.user.id,
      page: parseInt(page),
      limit: parseInt(limit),
      type,
      status
    });

    if (!transactions.success) {
      return res.status(400).json({
        success: false,
        error: transactions.error
      });
    }

    res.json({
      success: true,
      data: transactions.data,
      pagination: transactions.pagination
    });

  } catch (error) {
    logger.error('Transaction history fetch failed', {
      userId: req.user.id,
      error: error.message
    });

    res.status(500).json({
      success: false,
      error: 'Failed to fetch transaction history'
    });
  }
});

/**
 * GET SUPPORTED COUNTRIES AND CURRENCIES
 * 
 * Endpoint: GET /api/requireng/supported-destinations
 */
router.get('/supported-destinations', async (req, res) => {
  try {
    const supportedDestinations = {
      countries: [
        {
          code: 'US',
          name: 'United States',
          currency: 'USD',
          processingTime: '2-5 minutes',
          fees: {
            fixed: 5,
            percentage: 1.5
          }
        },
        {
          code: 'GB',
          name: 'United Kingdom',
          currency: 'GBP',
          processingTime: '2-5 minutes',
          fees: {
            fixed: 3,
            percentage: 1.5
          }
        },
        {
          code: 'CA',
          name: 'Canada',
          currency: 'CAD',
          processingTime: '2-5 minutes',
          fees: {
            fixed: 4,
            percentage: 1.5
          }
        },
        {
          code: 'AU',
          name: 'Australia',
          currency: 'AUD',
          processingTime: '2-5 minutes',
          fees: {
            fixed: 4,
            percentage: 1.5
          }
        },
        {
          code: 'EU',
          name: 'European Union',
          currency: 'EUR',
          processingTime: '2-5 minutes',
          fees: {
            fixed: 4,
            percentage: 1.5
          }
        }
      ],
      cryptoCurrencies: [
        {
          currency: 'USDT',
          name: 'Tether USD',
          networks: [
            {
              network: 'TRC20',
              name: 'TRON Network',
              fees: 'Low (~$1)',
              processingTime: '1-3 minutes'
            },
            {
              network: 'ERC20',
              name: 'Ethereum Network',
              fees: 'Variable ($5-50)',
              processingTime: '5-15 minutes'
            }
          ]
        },
        {
          currency: 'BTC',
          name: 'Bitcoin',
          networks: [
            {
              network: 'BTC',
              name: 'Bitcoin Network',
              fees: 'Variable ($1-20)',
              processingTime: '10-60 minutes'
            }
          ]
        },
        {
          currency: 'USDC',
          name: 'USD Coin',
          networks: [
            {
              network: 'ERC20',
              name: 'Ethereum Network',
              fees: 'Variable ($5-50)',
              processingTime: '5-15 minutes'
            }
          ]
        }
      ]
    };

    res.json({
      success: true,
      data: supportedDestinations
    });

  } catch (error) {
    logger.error('Supported destinations fetch failed', {
      error: error.message
    });

    res.status(500).json({
      success: false,
      error: 'Failed to fetch supported destinations'
    });
  }
});

/**
 * GET CURRENT EXCHANGE RATES
 * 
 * Endpoint: GET /api/requireng/exchange-rates
 */
router.get('/exchange-rates', async (req, res) => {
  try {
    const exchangeRates = await transactionEngine.getCurrentExchangeRates();

    if (!exchangeRates.success) {
      return res.status(400).json({
        success: false,
        error: exchangeRates.error
      });
    }

    res.json({
      success: true,
      data: exchangeRates.data,
      lastUpdated: exchangeRates.lastUpdated
    });

  } catch (error) {
    logger.error('Exchange rates fetch failed', {
      error: error.message
    });

    res.status(500).json({
      success: false,
      error: 'Failed to fetch exchange rates'
    });
  }
});

/**
 * CALCULATE TRANSFER FEES
 * 
 * Endpoint: POST /api/requireng/calculate-fees
 */
router.post('/calculate-fees', [
  body('amount').isFloat({ min: 1 }).withMessage('Amount is required'),
  body('fromCurrency').notEmpty().withMessage('From currency is required'),
  body('toCurrency').notEmpty().withMessage('To currency is required'),
  body('type').isIn(['cross_border_payment', 'crypto_sale']).withMessage('Invalid transaction type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { amount, fromCurrency, toCurrency, type, recipientCountry } = req.body;

    let calculation;

    if (type === 'cross_border_payment') {
      calculation = await transactionEngine.calculateCrossBorderFees({
        amount,
        fromCurrency,
        toCurrency,
        recipientCountry
      });
    } else {
      calculation = await transactionEngine.calculateCryptoSalePayout({
        amount,
        currency: fromCurrency,
        targetCurrency: toCurrency
      });
    }

    if (!calculation.success) {
      return res.status(400).json({
        success: false,
        error: calculation.error
      });
    }

    res.json({
      success: true,
      data: calculation
    });

  } catch (error) {
    logger.error('Fee calculation failed', {
      error: error.message
    });

    res.status(500).json({
      success: false,
      error: 'Fee calculation failed'
    });
  }
});

/**
 * WEBHOOK ENDPOINTS FOR PAYMENT CONFIRMATIONS
 */

/**
 * PAYMENT GATEWAY WEBHOOK
 * 
 * Handles payment confirmations from Paystack/Flutterwave
 */
router.post('/webhooks/payment-callback', async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'] || req.headers['verif-hash'];
    const gateway = req.headers['x-paystack-signature'] ? 'paystack' : 'flutterwave';

    // Verify webhook signature
    const isValidSignature = transactionEngine.verifyWebhookSignature(
      req.body,
      signature,
      gateway
    );

    if (!isValidSignature) {
      logger.warn('Invalid webhook signature', { gateway, signature });
      return res.status(400).json({
        success: false,
        error: 'Invalid signature'
      });
    }

    // Process the payment confirmation
    const result = await transactionEngine.processPaymentWebhook({
      gateway,
      payload: req.body
    });

    if (result.success) {
      logger.info('Payment webhook processed successfully', {
        gateway,
        transactionId: result.transactionId,
        status: result.status
      });
    }

    res.status(200).json({
      success: true,
      message: 'Webhook processed'
    });

  } catch (error) {
    logger.error('Payment webhook processing failed', {
      error: error.message,
      body: req.body
    });

    res.status(500).json({
      success: false,
      error: 'Webhook processing failed'
    });
  }
});

/**
 * TRANSFER COMPLETION WEBHOOK
 * 
 * Handles transfer completion confirmations
 */
router.post('/webhooks/transfer-callback', async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'] || req.headers['verif-hash'];
    const gateway = req.headers['x-paystack-signature'] ? 'paystack' : 'flutterwave';

    // Verify webhook signature
    const isValidSignature = transactionEngine.verifyWebhookSignature(
      req.body,
      signature,
      gateway
    );

    if (!isValidSignature) {
      logger.warn('Invalid transfer webhook signature', { gateway, signature });
      return res.status(400).json({
        success: false,
        error: 'Invalid signature'
      });
    }

    // Process the transfer confirmation
    const result = await transactionEngine.processTransferWebhook({
      gateway,
      payload: req.body
    });

    if (result.success) {
      logger.info('Transfer webhook processed successfully', {
        gateway,
        transactionId: result.transactionId,
        status: result.status
      });
    }

    res.status(200).json({
      success: true,
      message: 'Transfer webhook processed'
    });

  } catch (error) {
    logger.error('Transfer webhook processing failed', {
      error: error.message,
      body: req.body
    });

    res.status(500).json({
      success: false,
      error: 'Transfer webhook processing failed'
    });
  }
});

module.exports = router;
