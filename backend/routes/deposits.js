const express = require('express');
const router = express.Router();
const { db: knex } = require('../config/supabase');
const logger = require('../utils/logger');
const depositMonitorService = require('../services/depositMonitorService');

/**
 * GET /api/deposits
 * Get user's deposit history
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { limit = 20, offset = 0, status, currency } = req.query;

    let query = knex('deposits')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    // Apply filters
    if (status) {
      query = query.where({ status });
    }

    if (currency) {
      query = query.where({ currency });
    }

    const deposits = await query;

    res.json({
      success: true,
      data: {
        deposits,
        pagination: {
          limit: parseInt(limit),
          offset: parseInt(offset)
        }
      }
    });

  } catch (error) {
    logger.error('Error getting deposits:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve deposits' });
  }
});

/**
 * POST /api/deposits/generate-address
 * Generate a new deposit address for a cryptocurrency
 */
router.post('/generate-address', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { currency, network } = req.body;

    if (!currency) {
      return res.status(400).json({ 
        success: false, 
        message: 'Currency is required' 
      });
    }

    // Generate a mock address for development
    const address = `${currency.toLowerCase()}_${userId}_${Date.now()}`;
    
    // Store the address in the database
    const [depositAddress] = await knex('deposit_addresses').insert({
      user_id: userId,
      currency,
      network: network || 'mainnet',
      address,
      status: 'active',
      created_at: new Date(),
      updated_at: new Date()
    }).returning('*');

    res.json({
      success: true,
      data: {
        address,
        currency,
        network: network || 'mainnet',
        qrCode: `data:image/svg+xml;base64,${Buffer.from(`<svg><text>${address}</text></svg>`).toString('base64')}`
      }
    });

  } catch (error) {
    logger.error('Error generating deposit address:', error);
    res.status(500).json({ success: false, message: 'Failed to generate deposit address' });
  }
});

/**
 * GET /api/deposits/addresses
 * Get user's deposit addresses
 */
router.get('/addresses', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const addresses = await knex('deposit_addresses')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc');

    res.json({
      success: true,
      data: addresses
    });

  } catch (error) {
    logger.error('Error getting deposit addresses:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve deposit addresses' });
  }
});

/**
 * GET /api/deposits/status
 * Get deposit monitoring status
 */
router.get('/status', async (req, res) => {
  try {
    // Get network status
    const networkStatus = await knex('network_status')
      .select('*')
      .orderBy('updated_at', 'desc');

    // Get deposit statistics
    const stats = await knex('deposit_statistics')
      .select('*')
      .orderBy('date', 'desc')
      .limit(7);

    res.json({
      success: true,
      data: {
        networks: networkStatus,
        statistics: stats,
        monitoring: {
          active: true,
          lastCheck: new Date()
        }
      }
    });

  } catch (error) {
    logger.error('Error getting deposit status:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve deposit status' });
  }
});

/**
 * POST /api/deposits/check-balance
 * Manually check wallet balance for deposits
 */
router.post('/check-balance', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { walletAddress, currency } = req.body;

    if (!walletAddress || !currency) {
      return res.status(400).json({ 
        success: false, 
        message: 'Wallet address and currency are required' 
      });
    }

    // Check if the wallet belongs to the user
    const wallet = await knex('wallets')
      .where('wallet_address', walletAddress)
      .where('crypto_type', currency)
      .where('user_id', userId)
      .first();

    if (!wallet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Wallet not found or does not belong to user' 
      });
    }

    // Check balance using deposit monitor service
    const result = await depositMonitorService.checkWalletBalance(walletAddress, currency);

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('Error checking wallet balance:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to check wallet balance',
      error: error.message 
    });
  }
});

module.exports = router;



