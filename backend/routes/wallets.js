const express = require('express');
const router = express.Router();
const { authenticateToken, requireVerification } = require('../middleware/auth');
const WalletService = require('../services/walletService');
const ExchangeRateService = require('../services/exchange-rates');
const logger = require('../utils/logger');
const { db: knex } = require('../config/database');

const walletService = new WalletService();
const exchangeRateService = ExchangeRateService;

// Test endpoint for debugging (remove in production)
router.get('/test', async (req, res) => {
  try {
    // Use a test user ID for debugging
    const testUserId = 'test-user-123';
    logger.info(`Test wallet request for user: ${testUserId}`);
    
    // Use the new enhanced method that includes USD/NGN conversion
    const walletData = await walletService.getUserWalletsWithValues(testUserId);
    
    res.json({
      success: true,
      data: walletData
    });
    
  } catch (error) {
    logger.error('Error in test wallet route:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get wallet information'
    });
  }
});

// Get user's wallet information with USD and NGN values
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    logger.info(`Wallet request for user: ${userId}`);
    
    // CRITICAL: Ensure wallet addresses are permanent before returning
    await walletService.validateAllWalletAddresses(userId);
    
    // Use the new enhanced method that includes USD/NGN conversion
    const walletData = await walletService.getUserWalletsWithValues(userId);
    
    res.json({
      success: true,
      data: walletData
    });
    
  } catch (error) {
    logger.error('Error in /me wallet route:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get wallet information'
    });
  }
});

// Create a new wallet for a specific cryptocurrency
router.post('/create', authenticateToken, requireVerification, async (req, res) => {
  try {
    const { cryptoType } = req.body;
    const userId = req.user.id;
    
    if (!cryptoType) {
      return res.status(400).json({
        success: false,
        message: 'Cryptocurrency type is required'
      });
    }
    
    logger.info(`Creating ${cryptoType} wallet for user: ${userId}`);
    
    // Check if user already has a wallet for this crypto
    const existingWallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: cryptoType })
      .first();
    
    if (existingWallet) {
      return res.status(400).json({
        success: false,
        message: `Wallet for ${cryptoType} already exists`
      });
    }
    
    // Generate new wallet
    const walletData = await walletService.generateWallet(cryptoType, userId);
    
    // Save to database
    const [wallet] = await knex('wallets').insert({
      user_id: userId,
      crypto_type: cryptoType,
      address: walletData.address,
      encrypted_private_key: JSON.stringify(walletData.encryptedPrivateKey),
      network: walletData.network,
      balance: '0',
      created_at: new Date(),
      updated_at: new Date()
    }).returning('*');
    
    res.json({
      success: true,
      data: {
        id: wallet.id,
        cryptoType: wallet.crypto_type,
        address: wallet.address,
        network: wallet.network,
        balance: wallet.balance,
        lastUpdated: wallet.updated_at
      }
    });
    
  } catch (error) {
    logger.error('Error creating wallet:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create wallet'
    });
  }
});

// Get wallet balance with USD and NGN conversion
router.get('/balance/:cryptoType', authenticateToken, async (req, res) => {
  try {
    const { cryptoType } = req.params;
    const userId = req.user.id;
    
    const balanceData = await walletService.getWalletBalanceWithConversion(userId, cryptoType);
    
    res.json({
      success: true,
      data: {
        cryptoType,
        ...balanceData
      }
    });
    
  } catch (error) {
    logger.error(`Error getting balance for ${req.params.cryptoType}:`, error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get wallet balance'
    });
  }
});

// Send cryptocurrency
router.post('/send', authenticateToken, requireVerification, async (req, res) => {
  try {
    const { amount, currency, recipientAddress } = req.body;
    const userId = req.user.id;
    
    if (!amount || !currency || !recipientAddress) {
      return res.status(400).json({
        success: false,
        message: 'Amount, currency, and recipient address are required'
      });
    }
    
    // CRITICAL: Ensure wallet address is permanent before sending
    await walletService.preventAddressChanges(userId, currency);
    
    // Validate address
    if (!walletService.validateAddress(recipientAddress, currency)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recipient address'
      });
    }
    
    // Get user's wallet
    const wallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: currency })
      .first();
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: `Wallet for ${currency} not found`
      });
    }
    
    // Check balance including fees
    const currentBalance = parseFloat(wallet.balance);
    const sendAmount = parseFloat(amount);
    
    // Calculate fees (these should match frontend fees)
    const networkFee = 0.005; // This should be dynamic based on currency
    const withdrawalFee = 0.005; // This should be dynamic based on currency
    const totalFees = networkFee + withdrawalFee;
    const totalRequired = sendAmount + totalFees;
    
    if (currentBalance < totalRequired) {
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. Required: ${totalRequired.toFixed(6)} (including ${totalFees.toFixed(6)} fees). Available: ${currentBalance.toFixed(6)}`
      });
    }
    
    // Update balance including fees (in production, this would be a real blockchain transaction)
    const newBalance = currentBalance - totalRequired;
    await walletService.updateWalletBalance(userId, currency, newBalance);
    
    // Create transaction record
    const [transaction] = await knex('crypto_transactions').insert({
      user_id: userId,
      wallet_id: wallet.id,
      type: 'send',
      amount: sendAmount.toString(),
      currency: currency,
      recipient_address: recipientAddress,
      network_fee: networkFee.toString(),
      withdrawal_fee: withdrawalFee.toString(),
      total_fees: totalFees.toString(),
      status: 'completed',
      created_at: new Date(),
      updated_at: new Date()
    }).returning('*');
    
    res.json({
      success: true,
      data: {
        transactionId: transaction.id,
        amount: sendAmount,
        currency: currency,
        recipientAddress: recipientAddress,
        networkFee: networkFee,
        withdrawalFee: withdrawalFee,
        totalFees: totalFees,
        newBalance: newBalance,
        status: 'completed'
      }
    });
    
  } catch (error) {
    logger.error('Error sending cryptocurrency:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to send cryptocurrency'
    });
  }
});

// Swap cryptocurrency (legacy endpoint - redirects to new swap service)
router.post('/swap', authenticateToken, requireVerification, async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount } = req.body;
    const userId = req.user.id;
    
    if (!fromCurrency || !toCurrency || !amount) {
      return res.status(400).json({
        success: false,
        message: 'From currency, to currency, and amount are required'
      });
    }
    
    // Use the new swap service
    const SwapService = require('../services/swapService');
    const swapService = new SwapService();
    
    const result = await swapService.executeSwap(userId, fromCurrency, toCurrency, amount);
    
    res.json({
      success: true,
      data: result
    });
    
  } catch (error) {
    logger.error('Error swapping cryptocurrency:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to swap cryptocurrency'
    });
  }
});

// Get supported cryptocurrencies
router.get('/supported-cryptos', async (req, res) => {
  try {
    const supportedCryptos = walletService.getSupportedCryptos();
    
    res.json({
      success: true,
      data: supportedCryptos
    });
    
  } catch (error) {
    logger.error('Error getting supported cryptocurrencies:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get supported cryptocurrencies'
    });
  }
});

// Get real-time exchange rates
router.get('/exchange-rates', async (req, res) => {
  try {
    const cryptoIdMapping = exchangeRateService.getCryptoIdMapping();
    const cryptoIds = Object.values(cryptoIdMapping);
    
    const prices = await exchangeRateService.getMultiplePrices(cryptoIds);
    const usdToNgnRate = await exchangeRateService.getUSDToNGNRate();
    
    // Format response with crypto symbols
    const rates = {};
    Object.keys(cryptoIdMapping).forEach(symbol => {
      const cryptoId = cryptoIdMapping[symbol];
      if (prices.usd[cryptoId] && prices.ngn[cryptoId]) {
        rates[symbol] = {
          usd: prices.usd[cryptoId],
          ngn: prices.ngn[cryptoId],
          symbol: symbol
        };
      }
    });
    
    res.json({
      success: true,
      data: {
        rates: rates,
        usdToNgnRate: usdToNgnRate,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    logger.error('Error fetching exchange rates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exchange rates'
    });
  }
});

// Validate wallet permanence (ensure address never changes)
router.get('/validate-permanence/:cryptoType', authenticateToken, async (req, res) => {
  try {
    const { cryptoType } = req.params;
    const userId = req.user.id;
    
    const permanenceData = await walletService.validateWalletPermanence(userId, cryptoType);
    
    res.json({
      success: true,
      data: permanenceData
    });
    
  } catch (error) {
    logger.error(`Error validating wallet permanence for ${req.params.cryptoType}:`, error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to validate wallet permanence'
    });
  }
});

// Validate address
router.post('/validate-address', authenticateToken, async (req, res) => {
  try {
    const { address, cryptoType } = req.body;
    
    if (!address || !cryptoType) {
      return res.status(400).json({
        success: false,
        message: 'Address and cryptocurrency type are required'
      });
    }
    
    const isValid = walletService.validateAddress(address, cryptoType);
    
    res.json({
      success: true,
      data: {
        address: address,
        cryptoType: cryptoType,
        isValid: isValid
      }
    });
    
  } catch (error) {
    logger.error('Error validating address:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate address'
    });
  }
});

// CRITICAL: Get permanent wallet address (for Require.ng consistency)
router.get('/permanent-address/:cryptoType', authenticateToken, async (req, res) => {
  try {
    const { cryptoType } = req.params;
    const userId = req.user.id;
    
    logger.info(`Getting permanent wallet address for user ${userId}, ${cryptoType}`);
    
    const permanentAddress = await walletService.getPermanentWalletAddress(userId, cryptoType);
    
    res.json({
      success: true,
      data: permanentAddress
    });
    
  } catch (error) {
    logger.error(`Error getting permanent wallet address for ${req.params.cryptoType}:`, error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get permanent wallet address'
    });
  }
});

// CRITICAL: Validate all wallet addresses for permanence
router.get('/validate-permanence', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    logger.info(`Validating all wallet addresses for user ${userId}`);
    
    const validationResults = await walletService.validateAllWalletAddresses(userId);
    
    res.json({
      success: true,
      data: validationResults
    });
    
  } catch (error) {
    logger.error('Error validating wallet permanence:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to validate wallet permanence'
    });
  }
});

// CRITICAL: Lock wallet addresses to prevent changes
router.post('/lock-addresses', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { cryptoTypes } = req.body; // Array of crypto types to lock
    
    if (!cryptoTypes || !Array.isArray(cryptoTypes)) {
      return res.status(400).json({
        success: false,
        message: 'Crypto types array is required'
      });
    }
    
    logger.info(`Locking wallet addresses for user ${userId}: ${cryptoTypes.join(', ')}`);
    
    const lockResults = [];
    
    for (const cryptoType of cryptoTypes) {
      try {
        const lockResult = await walletService.preventAddressChanges(userId, cryptoType);
        lockResults.push({
          cryptoType,
          success: true,
          data: lockResult
        });
      } catch (error) {
        lockResults.push({
          cryptoType,
          success: false,
          error: error.message
        });
      }
    }
    
    res.json({
      success: true,
      data: {
        userId,
        lockResults,
        lockedAt: new Date()
      }
    });
    
  } catch (error) {
    logger.error('Error locking wallet addresses:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to lock wallet addresses'
    });
  }
});

module.exports = router;
