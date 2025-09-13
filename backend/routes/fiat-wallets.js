const express = require('express');
const router = express.Router();
const FiatService = require('../services/fiatService');
const logger = require('../utils/logger');

// Initialize services
const fiatService = new FiatService();

/**
 * GET /api/fiat-wallets
 * Get user's fiat wallets
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const result = await fiatService.getUserFiatWallets(userId);
    res.json({ success: true, data: result });

  } catch (error) {
    logger.error('Error getting fiat wallets:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve fiat wallets' });
  }
});

/**
 * POST /api/fiat-wallets/deposit
 * Process fiat deposit
 */
router.post('/deposit', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { currency, amount, paymentMethod, paymentReference } = req.body;

    // Validate input
    if (!currency || !amount || !paymentMethod) {
      return res.status(400).json({ 
        success: false, 
        message: 'Currency, amount, and payment method are required' 
      });
    }

    const result = await fiatService.processFiatDeposit(
      userId, 
      currency, 
      amount, 
      paymentMethod, 
      paymentReference
    );

    res.json({ success: true, data: result });

  } catch (error) {
    logger.error('Error processing fiat deposit:', error);
    res.status(500).json({ success: false, message: 'Failed to process deposit' });
  }
});

/**
 * POST /api/fiat-wallets/buy-crypto
 * Buy crypto with fiat
 */
router.post('/buy-crypto', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { fromCurrency, toCurrency, amount } = req.body;

    // Validate input
    if (!fromCurrency || !toCurrency || !amount) {
      return res.status(400).json({ 
        success: false, 
        message: 'From currency, to currency, and amount are required' 
      });
    }

    const result = await fiatService.buyCryptoWithFiat(
      userId, 
      fromCurrency, 
      toCurrency, 
      amount
    );

    res.json({ success: true, data: result });

  } catch (error) {
    logger.error('Error buying crypto with fiat:', error);
    res.status(500).json({ success: false, message: 'Failed to buy crypto' });
  }
});

/**
 * GET /api/fiat-wallets/supported-assets
 * Get supported fiat assets
 */
router.get('/supported-assets', async (req, res) => {
  try {
    const assets = fiatService.getAllSupportedAssets();
    res.json({ success: true, data: assets });

  } catch (error) {
    logger.error('Error getting supported assets:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve supported assets' });
  }
});

module.exports = router;



