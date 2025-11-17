const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticateToken } = require('../middleware/auth');
const kycMiddleware = require('../middleware/kycMiddleware');
const exchangeRateService = require('../services/exchange-rates');
const logger = require('../utils/logger');
const BitcoinTxService = require('../services/bitcoinTransactionService');
const EnhancedKeyManagementService = require('../services/enhancedKeyManagementService');

// Get current user's transactions (alias used by frontend: /transactions/me)
router.get('/me', authenticateToken, kycMiddleware.bypassKYC(), async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit || '50', 10);

    const { data: transactions, error } = await supabaseAdmin
      .from('crypto_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    return res.json({ success: true, transactions: transactions || [] });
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

// Fee estimate endpoint (BTC)
router.get('/fees/bitcoin', async (req, res) => {
  try {
    const satsPerVb = await BitcoinTxService.estimateFeeRate();
    res.json({ success: true, data: { satsPerVb } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to fetch fee estimate' });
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
router.get('/user/:userId', authenticateToken, kycMiddleware.requireKYC('basic'), async (req, res) => {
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
    
    // Ensure strict match irrespective of type (string/number)
    if (String(req.user.id) !== String(userId)) {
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
    const sortOrder = (req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';

    console.log('🔍 Query parameters:', { limit, offset, status, type, currency, startDate, endDate, sortBy, sortOrder });

    // Fetch crypto transactions
    const cryptoRows = await db('crypto_transactions')
      .where({ user_id: userId });

    // Fetch NGN (fiat) transactions
    let fiatRows = [];
    try {
      fiatRows = await db('ngn_transactions')
        .where({ user_id: userId });
    } catch (e) {
      // If fiat table missing, continue with crypto only
      fiatRows = [];
    }

    // Normalize crypto transactions
    const normalizedCrypto = cryptoRows.map((t) => ({
      id: `crypto_${t.id}`,
      type: t.type || 'activity',
      status: t.status || 'completed',
      amount: parseFloat(t.amount || 0),
      currency: (t.currency || '').toUpperCase(),
      recipient_address: t.recipient_address || null,
      sender_address: t.sender_address || null,
      transaction_hash: t.transaction_hash || t.tx_hash || null,
      created_at: t.created_at || new Date(),
    }));

    // Normalize fiat transactions (NGN ledger)
    const normalizedFiat = fiatRows.map((t) => ({
      id: `fiat_${t.id}`,
      type: (t.type === 'withdrawal' || t.type === 'fiat_transfer' || t.type === 'transfer') ? 'withdrawal' : 'deposit',
      status: t.status || 'completed',
      amount: parseFloat(t.amount || 0),
      currency: 'NGN',
      recipient_address: null,
      sender_address: null,
      transaction_hash: t.source_transaction_id || null,
      created_at: t.created_at || new Date(),
    }));

    // Merge and sort
    let merged = [...normalizedCrypto, ...normalizedFiat];

    // Apply filters in-memory across unified set
    if (status && status !== 'all') {
      merged = merged.filter((t) => t.status === status);
    }
    if (type && type !== 'all') {
      merged = merged.filter((t) => t.type === type);
    }
    if (currency) {
      merged = merged.filter((t) => t.currency === currency);
    }
    if (startDate) {
      const s = new Date(startDate).getTime();
      merged = merged.filter((t) => new Date(t.created_at).getTime() >= s);
    }
    if (endDate) {
      const e = new Date(endDate).getTime();
      merged = merged.filter((t) => new Date(t.created_at).getTime() <= e);
    }

    merged.sort((a, b) => {
      const av = new Date(a.created_at).getTime();
      const bv = new Date(b.created_at).getTime();
      return sortOrder === 'asc' ? av - bv : bv - av;
    });

    const total = merged.length;
    const paged = merged.slice(offset, offset + limit);
    console.log('🔍 Found transactions (merged):', total);

    // If no transactions found, return empty response
    if (!paged || paged.length === 0) {
      console.log('🔍 No transactions found for user, returning empty response');
      return res.json({
        success: true,
        data: [],
        pagination: {
          total: total,
          limit,
          offset,
          hasMore: offset + limit < total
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

    // Compute statistics over merged set
    const stats = paged.reduce((acc, t) => {
      const amt = Number(t.amount) || 0;
      if (t.type === 'send') acc.totalSent += amt;
      if (t.type === 'receive' || t.type === 'deposit') acc.totalReceived += amt;
      if (t.type === 'swap') acc.totalSwapped += amt;
      if (t.status === 'completed') acc.completedCount += 1;
      if (t.status === 'pending') acc.pendingCount += 1;
      if (t.status === 'failed') acc.failedCount += 1;
      return acc;
    }, { totalSent: 0, totalReceived: 0, totalSwapped: 0, completedCount: 0, pendingCount: 0, failedCount: 0 });

    console.log('🔍 Sending response with', transactions.length, 'transactions');
    
    res.json({ 
      success: true, 
      data: paged || [],
      pagination: {
        total: total,
        limit,
        offset,
        hasMore: offset + limit < total
      },
      statistics: {
        totalSent: stats.totalSent,
        totalReceived: stats.totalReceived,
        totalSwapped: stats.totalSwapped,
        completedCount: stats.completedCount,
        pendingCount: stats.pendingCount,
        failedCount: stats.failedCount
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
router.get('/:transactionId', authenticateToken, kycMiddleware.requireKYC('basic'), async (req, res) => {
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
router.get('/user/:userId/stats', authenticateToken, kycMiddleware.requireKYC('basic'), async (req, res) => {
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
router.post('/sell-crypto', authenticateToken, kycMiddleware.requireKYC('basic'), async (req, res) => {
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

    // Calculate expected payout in NGN (with platform fee)
    const numericAmount = parseFloat(amount);
    const usdValue = numericAmount * (cryptoRate.USD || 0);
    const grossNgnValue = numericAmount * (cryptoRate.NGN || 0);
    const platformFee = grossNgnValue * 0.005; // 0.5% fee
    const netNgnAmount = grossNgnValue - platformFee;

    // Deduct crypto balance
    const wallet = await db('wallets').where({ user_id: userId, crypto_type: currency }).first();
    if (!wallet) {
      return res.status(404).json({ success: false, message: `Wallet for ${currency} not found` });
    }
    const currentBalance = parseFloat(wallet.balance || '0');
    if (currentBalance < numericAmount) {
      return res.status(400).json({ success: false, message: 'Insufficient crypto balance' });
    }
    const newCryptoBalance = (currentBalance - numericAmount).toString();
    await db('wallets').where({ id: wallet.id }).update({ balance: newCryptoBalance, updated_at: new Date() });

    // Record crypto sell transaction as completed
    const [sellTx] = await db('crypto_transactions').insert({
      user_id: userId,
      type: 'sell',
      currency: currency,
      network: network,
      amount: numericAmount,
      usd_value: usdValue,
      ngn_value: netNgnAmount,
      status: 'completed',
      bank_account: JSON.stringify(bankAccount || {}),
      created_at: new Date(),
      updated_at: new Date()
    }).returning('*');

    // Ensure NGN wallet exists & credit NGN
    let ngnWallet = await db('wallets').where({ user_id: userId, currency: 'NGN' }).first();
    if (!ngnWallet) {
      const [created] = await db('wallets').insert({
        user_id: userId,
        wallet_type: 'fiat',
        currency: 'NGN',
        crypto_type: 'NGN',
        balance: '0',
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
      }).returning('*');
      ngnWallet = created;
    }
    const ngnCurrent = parseFloat(ngnWallet.balance || '0');
    const ngnNew = (ngnCurrent + netNgnAmount).toString();
    const [ngnUpdated] = await db('wallets').where({ id: ngnWallet.id }).update({ balance: ngnNew, updated_at: new Date() }).returning('*');

    // NGN ledger entry (best-effort)
    try {
      await db('ngn_transactions').insert({
        user_id: userId,
        wallet_id: ngnWallet.id,
        type: 'crypto_conversion',
        amount: netNgnAmount.toString(),
        fee: platformFee.toString(),
        source_transaction_id: sellTx.id,
        created_at: new Date(),
        status: 'completed'
      });
    } catch (_) {}

    res.json({
      success: true,
      data: {
        transactionId: sellTx.id,
        ngnAmountReceived: netNgnAmount,
        platformFee,
        newCryptoBalance,
        newNgnBalance: ngnUpdated.balance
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
router.post('/resolve-account', authenticateToken, kycMiddleware.requireKYC('basic'), async (req, res) => {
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

// Bitcoin send endpoint (MVP)
router.post('/send-bitcoin', authenticateToken, kycMiddleware.requireKYC('basic'), async (req, res) => {
  try {
    const { recipientAddress, amount } = req.body; // amount in BTC
    const userId = req.user.id;

    if (!recipientAddress || !amount) {
      return res.status(400).json({ success: false, message: 'recipientAddress and amount are required' });
    }

    const kms = new EnhancedKeyManagementService();
    const isValid = kms.validateAddress(recipientAddress, 'BTC');
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid Bitcoin address' });
    }

    // Load BTC wallet for user
    const wallet = await db('wallets').where({ user_id: userId, crypto_type: 'BTC' }).first();
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'BTC wallet not found' });
    }

    // Derive mnemonic and build/sign transaction
    const mnemonic = kms.decryptSeedPhrase(wallet.encrypted_seed_phrase, userId);
    const sats = Math.floor(parseFloat(amount) * 1e8);
    if (!Number.isFinite(sats) || sats <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }

    const derivationPath = wallet.derivation_path || "m/44'/0'/0'/0/0";
    const { txHex, fee } = await BitcoinTxService.buildAndSign({
      mnemonic,
      derivationPath,
      fromAddress: wallet.address,
      toAddress: recipientAddress,
      amountSats: sats,
      changeAddress: wallet.address,
    });

    // Broadcast
    const txid = await BitcoinTxService.broadcast(txHex);

    // Record transaction (best-effort)
    try {
      await db('crypto_transactions').insert({
        user_id: userId,
        type: 'send',
        currency: 'BTC',
        network: 'bitcoin',
        amount: (sats / 1e8).toString(),
        recipient_address: recipientAddress,
        network_fee: (fee / 1e8).toString(),
        status: 'completed',
        transaction_hash: txid,
        created_at: new Date(),
        updated_at: new Date(),
      });
    } catch (e) {
      logger.warn('Failed to persist BTC transaction record:', e.message);
    }

    return res.json({ success: true, data: { txid, feeSats: fee } });
  } catch (error) {
    logger.error('BTC send failed:', error);
    if (error.message && error.message.includes('INSUFFICIENT_FUNDS')) {
      return res.status(400).json({ success: false, code: 'INSUFFICIENT_FUNDS', message: 'Insufficient funds to cover amount + fees' });
    }
    return res.status(500).json({ success: false, message: 'Failed to send BTC' });
  }
});
