const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const exchangeRateService = require('../services/exchange-rates');
const logger = require('../utils/logger');

// Get current user's transactions (alias used by frontend: /transactions/me)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit || '50', 10);

    const transactions = await db('crypto_transactions')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit);

    return res.json({ success: true, transactions: transactions });
  } catch (error) {
    logger.error('Error fetching current user transactions:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transactions' });
  }
});

// Test endpoint for transactions (no auth required)
router.get('/test', async (req, res) => {
  try {
    const testUserId = 1; // Test user ID
    const limit = parseInt(req.query.limit || '10', 10);

    const transactions = await db('crypto_transactions')
      .where({ user_id: testUserId })
      .orderBy('created_at', 'desc')
      .limit(limit);

    return res.json({ 
      success: true, 
      data: { 
        transactions: transactions,
        totalTransactions: transactions.length,
        userId: testUserId
      }
    });
  } catch (error) {
    logger.error('Error fetching test transactions:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch test transactions', error: error.message });
  }
});

// Health check endpoint
router.get('/health', async (req, res) => {
  try {
    const dbConnected = await testDbConnection();
    if (dbConnected) {
      res.json({ 
        success: true, 
        message: 'Transactions service is healthy',
        database: 'connected'
      });
    } else {
      res.status(503).json({ 
        success: false, 
        message: 'Database connection failed',
        database: 'disconnected'
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Health check failed',
      error: error.message
    });
  }
});

// Test database connection
const testDbConnection = async () => {
  try {
    await db.raw('SELECT 1');
    console.log('✅ Database connection test successful');
    return true;
  } catch (error) {
    console.error('❌ Database connection test failed:', error);
    return false;
  }
};

// Get user transactions (authenticated) with enhanced filtering
router.get('/user/:userId', authenticateToken, async (req, res) => {
  try {
    // Test database connection first
    const dbConnected = await testDbConnection();
    if (!dbConnected) {
      return res.status(503).json({ 
        success: false, 
        message: 'Database connection error. Please try again later.' 
      });
    }

    const { userId } = req.params;
    console.log('🔍 Fetching transactions for user:', userId);
    
    if (req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const limit = parseInt(req.query.limit || '50', 10);
    const offset = parseInt(req.query.offset || '0', 10);
    const status = req.query.status;
    const type = req.query.type;
    const currency = req.query.currency;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;
    const sortBy = req.query.sortBy || 'created_at';
    const sortOrder = req.query.sortOrder || 'desc';

    console.log('🔍 Query parameters:', { limit, offset, status, type, currency, startDate, endDate, sortBy, sortOrder });

    // Build query
    let query = db('crypto_transactions').where({ user_id: userId });

    // Apply filters
    if (status && status !== 'all') {
      query = query.where('status', status);
    }
    if (type && type !== 'all') {
      query = query.where('type', type);
    }
    if (currency) {
      query = query.where('currency', currency);
    }
    if (startDate) {
      query = query.where('created_at', '>=', new Date(startDate));
    }
    if (endDate) {
      query = query.where('created_at', '<=', new Date(endDate));
    }

    // Apply sorting
    query = query.orderBy(sortBy, sortOrder);

    // Apply pagination
    query = query.limit(limit).offset(offset);

    const transactions = await query;
    console.log('🔍 Found transactions:', transactions.length);

    // If no transactions found, return empty response
    if (!transactions || transactions.length === 0) {
      console.log('🔍 No transactions found for user, returning empty response');
      return res.json({
        success: true,
        data: [],
        pagination: {
          total: 0,
          limit,
          offset,
          hasMore: false
        },
        statistics: {
          totalSent: 0,
          totalReceived: 0,
          totalSwapped: 0,
          completedCount: 0,
          pendingCount: 0,
          failedCount: 0
        }
      });
    }

    // Get total count for pagination
    let countQuery = db('crypto_transactions').where({ user_id: userId });
    if (status && status !== 'all') countQuery = countQuery.where('status', status);
    if (type && type !== 'all') countQuery = countQuery.where('type', type);
    if (currency) countQuery = countQuery.where('currency', currency);
    if (startDate) countQuery = countQuery.where('created_at', '>=', new Date(startDate));
    if (endDate) countQuery = countQuery.where('created_at', '<=', new Date(endDate));

    const totalCount = await countQuery.count('* as count').first();
    console.log('🔍 Total count:', totalCount);

    // Get transaction statistics
    const statsQuery = db('crypto_transactions').where({ user_id: userId });
    if (status && status !== 'all') statsQuery.where('status', status);
    if (type && type !== 'all') statsQuery.where('type', type);
    if (currency) statsQuery.where('currency', currency);
    if (startDate) statsQuery.where('created_at', '>=', new Date(startDate));
    if (endDate) statsQuery.where('created_at', '<=', new Date(endDate));

    const stats = await statsQuery
      .select(
        db.raw("SUM(CASE WHEN type = 'send' THEN CAST(amount AS DECIMAL(20,8)) ELSE 0 END) as total_sent"),
        db.raw("SUM(CASE WHEN type = 'receive' THEN CAST(amount AS DECIMAL(20,8)) ELSE 0 END) as total_received"),
        db.raw("SUM(CASE WHEN type = 'swap' THEN CAST(amount AS DECIMAL(20,8)) ELSE 0 END) as total_swapped"),
        db.raw("COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count"),
        db.raw("COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count"),
        db.raw("COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_count")
      )
      .first();

    console.log('🔍 Sending response with', transactions.length, 'transactions');
    
    res.json({ 
      success: true, 
      data: transactions || [],
      pagination: {
        total: parseInt(totalCount?.count || 0),
        limit,
        offset,
        hasMore: offset + limit < parseInt(totalCount?.count || 0)
      },
      statistics: {
        totalSent: parseFloat(stats?.total_sent || 0),
        totalReceived: parseFloat(stats?.total_received || 0),
        totalSwapped: parseFloat(stats?.total_swapped || 0),
        completedCount: parseInt(stats?.completed_count || 0),
        pendingCount: parseInt(stats?.pending_count || 0),
        failedCount: parseInt(stats?.failed_count || 0)
      }
    });
  } catch (error) {
    console.error('❌ Error fetching user transactions:', error);
    logger.error('Error fetching user transactions:', error);
    
    // Check if it's a database connection error
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      return res.status(503).json({ 
        success: false, 
        message: 'Database connection error. Please try again later.' 
      });
    }
    
    // Check if it's a table not found error
    if (error.message && error.message.includes('does not exist')) {
      console.error('❌ Table does not exist. Running migrations...');
      return res.status(503).json({ 
        success: false, 
        message: 'Database schema not ready. Please contact support.' 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch transactions',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get transaction by ID
router.get('/:transactionId', authenticateToken, async (req, res) => {
  try {
    const { transactionId } = req.params;
    const userId = req.user.id;

    const transaction = await db('crypto_transactions')
      .where({ id: transactionId, user_id: userId })
      .first();

    if (!transaction) {
      return res.status(404).json({ 
        success: false, 
        message: 'Transaction not found' 
      });
    }

    res.json({ success: true, data: transaction });
  } catch (error) {
    logger.error('Error fetching transaction:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transaction' });
  }
});

// Get transaction statistics for dashboard
router.get('/user/:userId/stats', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const period = req.query.period || '30d'; // 7d, 30d, 90d, 1y
    let daysAgo;
    switch (period) {
      case '7d': daysAgo = 7; break;
      case '30d': daysAgo = 30; break;
      case '90d': daysAgo = 90; break;
      case '1y': daysAgo = 365; break;
      default: daysAgo = 30;
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    // Get transaction statistics
    const stats = await db('crypto_transactions')
      .where({ user_id: userId })
      .where('created_at', '>=', startDate)
      .select(
        db.raw('COUNT(*) as total_transactions'),
        db.raw("SUM(CASE WHEN type = 'send' THEN CAST(amount AS DECIMAL(20,8)) ELSE 0 END) as total_sent"),
        db.raw("SUM(CASE WHEN type = 'receive' THEN CAST(amount AS DECIMAL(20,8)) ELSE 0 END) as total_received"),
        db.raw("SUM(CASE WHEN type = 'swap' THEN CAST(amount AS DECIMAL(20,8)) ELSE 0 END) as total_swapped"),
        db.raw("COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count"),
        db.raw("COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count"),
        db.raw("COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_count")
      )
      .first();

    // Get daily transaction counts for chart
    const dailyStats = await db('crypto_transactions')
      .where({ user_id: userId })
      .where('created_at', '>=', startDate)
      .select(
        db.raw('DATE(created_at) as date'),
        db.raw('COUNT(*) as count'),
        db.raw("SUM(CASE WHEN type = 'send' THEN CAST(amount AS DECIMAL(20,8)) ELSE 0 END) as sent_amount"),
        db.raw("SUM(CASE WHEN type = 'receive' THEN CAST(amount AS DECIMAL(20,8)) ELSE 0 END) as received_amount")
      )
      .groupBy(db.raw('DATE(created_at)'))
      .orderBy('date', 'asc');

    // Get top currencies by volume
    const topCurrencies = await db('crypto_transactions')
      .where({ user_id: userId })
      .where('created_at', '>=', startDate)
      .select('currency')
      .sum('amount as total_volume')
      .groupBy('currency')
      .orderBy('total_volume', 'desc')
      .limit(5);

    res.json({
      success: true,
      data: {
        period,
        summary: {
          totalTransactions: parseInt(stats.total_transactions || 0),
          totalSent: parseFloat(stats.total_sent || 0),
          totalReceived: parseFloat(stats.total_received || 0),
          totalSwapped: parseFloat(stats.total_swapped || 0),
          completedCount: parseInt(stats.completed_count || 0),
          pendingCount: parseInt(stats.pending_count || 0),
          failedCount: parseInt(stats.failed_count || 0)
        },
        dailyStats,
        topCurrencies: topCurrencies.map(c => ({
          currency: c.currency,
          totalVolume: parseFloat(c.total_volume || 0)
        }))
      }
    });
  } catch (error) {
    logger.error('Error fetching transaction statistics:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transaction statistics' });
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
    logger.error('Error creating sell transaction:', error);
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
    logger.error('Error resolving account:', error);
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
