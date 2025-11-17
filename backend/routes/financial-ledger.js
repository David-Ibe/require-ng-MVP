const express = require('express');
const router = express.Router();
const { db: knex } = require('../config/supabase');
const logger = require('../utils/logger');

/**
 * GET /api/financial-ledger
 * Get user's financial ledger/transaction history
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { limit = 50, offset = 0, type, currency } = req.query;

    let query = knex('crypto_transactions')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    // Apply filters
    if (type) {
      query = query.where({ type });
    }

    if (currency) {
      query = query.where({ currency });
    }

    const transactions = await query;

    // Get total count for pagination
    let countQuery = knex('crypto_transactions').where({ user_id: userId });
    if (type) countQuery = countQuery.where({ type });
    if (currency) countQuery = countQuery.where({ currency });
    
    const [{ count }] = await countQuery.count('* as count');

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          total: parseInt(count),
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: parseInt(offset) + parseInt(limit) < parseInt(count)
        }
      }
    });

  } catch (error) {
    logger.error('Error getting financial ledger:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve financial ledger' });
  }
});

/**
 * GET /api/financial-ledger/summary
 * Get financial summary for user
 */
router.get('/summary', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    // Get transaction counts by type
    const typeCounts = await knex('crypto_transactions')
      .where({ user_id: userId })
      .select('type')
      .count('* as count')
      .groupBy('type');

    // Get total volume by currency
    const currencyVolumes = await knex('crypto_transactions')
      .where({ user_id: userId })
      .where({ status: 'completed' })
      .select('currency')
      .sum('amount as total')
      .groupBy('currency');

    // Get recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentActivity = await knex('crypto_transactions')
      .where({ user_id: userId })
      .where('created_at', '>=', sevenDaysAgo)
      .count('* as count');

    res.json({
      success: true,
      data: {
        typeCounts,
        currencyVolumes,
        recentActivity: recentActivity[0]?.count || 0
      }
    });

  } catch (error) {
    logger.error('Error getting financial summary:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve financial summary' });
  }
});

/**
 * GET /api/financial-ledger/export
 * Export financial ledger data
 */
router.get('/export', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { format = 'json', startDate, endDate } = req.query;

    let query = knex('crypto_transactions').where({ user_id: userId });

    if (startDate) {
      query = query.where('created_at', '>=', new Date(startDate));
    }

    if (endDate) {
      query = query.where('created_at', '<=', new Date(endDate));
    }

    const transactions = await query.orderBy('created_at', 'desc');

    if (format === 'csv') {
      // Convert to CSV format
      const csvHeader = 'Date,Type,Currency,Amount,Status,Transaction Hash\n';
      const csvData = transactions.map(tx => 
        `${tx.created_at},${tx.type},${tx.currency},${tx.amount},${tx.status},${tx.transaction_hash || ''}`
      ).join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="financial-ledger.csv"');
      res.send(csvHeader + csvData);
    } else {
      res.json({
        success: true,
        data: {
          transactions,
          exportDate: new Date(),
          totalRecords: transactions.length
        }
      });
    }

  } catch (error) {
    logger.error('Error exporting financial ledger:', error);
    res.status(500).json({ success: false, message: 'Failed to export financial ledger' });
  }
});

module.exports = router;



