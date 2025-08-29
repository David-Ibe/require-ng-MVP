const express = require('express');
const router = express.Router();
const { authenticateToken, requireVerification } = require('../middleware/auth');
const SwapService = require('../services/swapService');
const logger = require('../utils/logger');

const swapService = new SwapService();

// Get swap rate for a currency pair
router.get('/rate/:fromCurrency/:toCurrency', authenticateToken, async (req, res) => {
  try {
    const { fromCurrency, toCurrency } = req.params;
    
    logger.info(`Getting swap rate for ${fromCurrency} to ${toCurrency}`);
    
    const swapRate = await swapService.getSwapRate(fromCurrency, toCurrency);
    
    res.json({
      success: true,
      data: swapRate
    });
    
  } catch (error) {
    logger.error('Error getting swap rate:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to get swap rate'
    });
  }
});

// Calculate swap details
router.post('/calculate', authenticateToken, async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount } = req.body;
    
    if (!fromCurrency || !toCurrency || !amount) {
      return res.status(400).json({
        success: false,
        message: 'From currency, to currency, and amount are required'
      });
    }
    
    logger.info(`Calculating swap: ${amount} ${fromCurrency} to ${toCurrency}`);
    
    const swapDetails = await swapService.calculateSwap(fromCurrency, toCurrency, amount);
    
    res.json({
      success: true,
      data: swapDetails
    });
    
  } catch (error) {
    logger.error('Error calculating swap:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to calculate swap'
    });
  }
});

// Execute swap
router.post('/execute', authenticateToken, requireVerification, async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount } = req.body;
    const userId = req.user.id;
    
    if (!fromCurrency || !toCurrency || !amount) {
      return res.status(400).json({
        success: false,
        message: 'From currency, to currency, and amount are required'
      });
    }
    
    logger.info(`Executing swap for user ${userId}: ${amount} ${fromCurrency} to ${toCurrency}`);
    
    const result = await swapService.executeSwap(userId, fromCurrency, toCurrency, amount);
    
    res.json({
      success: true,
      data: result
    });
    
  } catch (error) {
    logger.error('Error executing swap:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to execute swap'
    });
  }
});

// Get swap history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 20;
    
    logger.info(`Getting swap history for user ${userId}`);
    
    const swapHistory = await swapService.getSwapHistory(userId, limit);
    
    res.json({
      success: true,
      data: swapHistory
    });
    
  } catch (error) {
    logger.error('Error getting swap history:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get swap history'
    });
  }
});

// Get supported swap pairs
router.get('/pairs', async (req, res) => {
  try {
    const pairs = swapService.getSupportedPairs();
    
    res.json({
      success: true,
      data: pairs
    });
    
  } catch (error) {
    logger.error('Error getting supported pairs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get supported swap pairs'
    });
  }
});

// Validate swap request
router.post('/validate', authenticateToken, async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount } = req.body;
    
    if (!fromCurrency || !toCurrency || !amount) {
      return res.status(400).json({
        success: false,
        message: 'From currency, to currency, and amount are required'
      });
    }
    
    const validation = swapService.validateSwapRequest(fromCurrency, toCurrency, amount);
    
    res.json({
      success: true,
      data: validation
    });
    
  } catch (error) {
    logger.error('Error validating swap request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate swap request'
    });
  }
});

module.exports = router;
