const { db: knex } = require('../config/database');
const logger = require('../utils/logger');
const SecureLoggingService = require('./secureLoggingService');

/**
 * Database Optimization Service
 * Provides optimized database queries and performance monitoring
 */
class DatabaseOptimizationService {
  constructor() {
    this.secureLogger = new SecureLoggingService();
    this.queryCache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  /**
   * Get user with optimized query
   */
  async getUserById(userId, includeWallets = false) {
    try {
      const cacheKey = `user_${userId}_${includeWallets}`;
      
      // Check cache first
      if (this.queryCache.has(cacheKey)) {
        const cached = this.queryCache.get(cacheKey);
        if (Date.now() - cached.timestamp < this.cacheTimeout) {
          return cached.data;
        }
        this.queryCache.delete(cacheKey);
      }

      let query = knex('users')
        .select('id', 'email', 'first_name', 'last_name', 'phone', 'kyc_status', 'is_active', 'balance', 'created_at', 'updated_at')
        .where('id', userId)
        .first();

      if (includeWallets) {
        query = knex('users')
          .select(
            'users.id',
            'users.email',
            'users.first_name',
            'users.last_name',
            'users.phone',
            'users.kyc_status',
            'users.is_active',
            'users.balance',
            'users.created_at',
            'users.updated_at',
            knex.raw('json_agg(
              CASE 
                WHEN wallets.id IS NOT NULL 
                THEN json_build_object(
                  \'id\', wallets.id,
                  \'cryptoType\', wallets.crypto_type,
                  \'address\', wallets.address,
                  \'network\', wallets.network,
                  \'balance\', wallets.balance,
                  \'status\', wallets.status,
                  \'createdAt\', wallets.created_at,
                  \'updatedAt\', wallets.updated_at
                )
                ELSE NULL
              END
            ) FILTER (WHERE wallets.id IS NOT NULL) as wallets')
          )
          .leftJoin('wallets', 'users.id', 'wallets.user_id')
          .where('users.id', userId)
          .groupBy('users.id')
          .first();
      }

      const result = await query;
      
      // Cache result
      this.queryCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      this.secureLogger.error('Error getting user by ID:', { userId, error: error.message });
      throw error;
    }
  }

  /**
   * Get user wallets with optimized query
   */
  async getUserWallets(userId, cryptoType = null) {
    try {
      const cacheKey = `wallets_${userId}_${cryptoType || 'all'}`;
      
      // Check cache first
      if (this.queryCache.has(cacheKey)) {
        const cached = this.queryCache.get(cacheKey);
        if (Date.now() - cached.timestamp < this.cacheTimeout) {
          return cached.data;
        }
        this.queryCache.delete(cacheKey);
      }

      let query = knex('wallets')
        .select(
          'id',
          'crypto_type as cryptoType',
          'address',
          'network',
          'balance',
          'status',
          'created_at as createdAt',
          'updated_at as updatedAt'
        )
        .where('user_id', userId)
        .where('status', 'active')
        .orderBy('created_at', 'desc');

      if (cryptoType) {
        query = query.where('crypto_type', cryptoType);
      }

      const result = await query;
      
      // Cache result
      this.queryCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      this.secureLogger.error('Error getting user wallets:', { userId, cryptoType, error: error.message });
      throw error;
    }
  }

  /**
   * Get user transactions with pagination and filtering
   */
  async getUserTransactions(userId, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        type = null,
        currency = null,
        status = null,
        startDate = null,
        endDate = null
      } = options;

      const offset = (page - 1) * limit;

      let query = knex('crypto_transactions')
        .select(
          'id',
          'type',
          'amount',
          'currency',
          'recipient_address as recipientAddress',
          'network_fee as networkFee',
          'service_fee as serviceFee',
          'total_fees as totalFees',
          'status',
          'transaction_hash as transactionHash',
          'created_at as createdAt',
          'updated_at as updatedAt'
        )
        .where('user_id', userId)
        .orderBy('created_at', 'desc')
        .limit(limit)
        .offset(offset);

      // Apply filters
      if (type) {
        query = query.where('type', type);
      }
      if (currency) {
        query = query.where('currency', currency);
      }
      if (status) {
        query = query.where('status', status);
      }
      if (startDate) {
        query = query.where('created_at', '>=', startDate);
      }
      if (endDate) {
        query = query.where('created_at', '<=', endDate);
      }

      const [transactions, totalCount] = await Promise.all([
        query,
        this.getTransactionCount(userId, { type, currency, status, startDate, endDate })
      ]);

      return {
        transactions,
        pagination: {
          page,
          limit,
          total: totalCount,
          pages: Math.ceil(totalCount / limit)
        }
      };

    } catch (error) {
      this.secureLogger.error('Error getting user transactions:', { userId, options, error: error.message });
      throw error;
    }
  }

  /**
   * Get transaction count with filters
   */
  async getTransactionCount(userId, filters = {}) {
    try {
      const { type, currency, status, startDate, endDate } = filters;

      let query = knex('crypto_transactions')
        .count('* as count')
        .where('user_id', userId);

      if (type) query = query.where('type', type);
      if (currency) query = query.where('currency', currency);
      if (status) query = query.where('status', status);
      if (startDate) query = query.where('created_at', '>=', startDate);
      if (endDate) query = query.where('created_at', '<=', endDate);

      const result = await query.first();
      return parseInt(result.count);

    } catch (error) {
      this.secureLogger.error('Error getting transaction count:', { userId, filters, error: error.message });
      throw error;
    }
  }

  /**
   * Get wallet balance with optimized query
   */
  async getWalletBalance(userId, cryptoType) {
    try {
      const cacheKey = `balance_${userId}_${cryptoType}`;
      
      // Check cache first
      if (this.queryCache.has(cacheKey)) {
        const cached = this.queryCache.get(cacheKey);
        if (Date.now() - cached.timestamp < this.cacheTimeout) {
          return cached.data;
        }
        this.queryCache.delete(cacheKey);
      }

      const result = await knex('wallets')
        .select(
          'id',
          'crypto_type as cryptoType',
          'address',
          'network',
          'balance',
          'updated_at as lastUpdated'
        )
        .where('user_id', userId)
        .where('crypto_type', cryptoType)
        .where('status', 'active')
        .first();

      // Cache result
      this.queryCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      this.secureLogger.error('Error getting wallet balance:', { userId, cryptoType, error: error.message });
      throw error;
    }
  }

  /**
   * Get transaction by ID with optimized query
   */
  async getTransactionById(transactionId, userId = null) {
    try {
      let query = knex('crypto_transactions')
        .select(
          'id',
          'user_id as userId',
          'type',
          'amount',
          'currency',
          'recipient_address as recipientAddress',
          'network_fee as networkFee',
          'service_fee as serviceFee',
          'total_fees as totalFees',
          'status',
          'transaction_hash as transactionHash',
          'created_at as createdAt',
          'updated_at as updatedAt'
        )
        .where('id', transactionId);

      if (userId) {
        query = query.where('user_id', userId);
      }

      const result = await query.first();
      return result;

    } catch (error) {
      this.secureLogger.error('Error getting transaction by ID:', { transactionId, userId, error: error.message });
      throw error;
    }
  }

  /**
   * Get exchange rates with optimized query
   */
  async getExchangeRates(currencies = null) {
    try {
      const cacheKey = `exchange_rates_${currencies ? currencies.join(',') : 'all'}`;
      
      // Check cache first
      if (this.queryCache.has(cacheKey)) {
        const cached = this.queryCache.get(cacheKey);
        if (Date.now() - cached.timestamp < this.cacheTimeout) {
          return cached.data;
        }
        this.queryCache.delete(cacheKey);
      }

      let query = knex('exchange_rates')
        .select('currency', 'rate', 'timestamp')
        .orderBy('timestamp', 'desc');

      if (currencies && currencies.length > 0) {
        query = query.whereIn('currency', currencies);
      }

      const result = await query;
      
      // Cache result
      this.queryCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      this.secureLogger.error('Error getting exchange rates:', { currencies, error: error.message });
      throw error;
    }
  }

  /**
   * Get latest exchange rate for a currency
   */
  async getLatestExchangeRate(currency) {
    try {
      const cacheKey = `latest_rate_${currency}`;
      
      // Check cache first
      if (this.queryCache.has(cacheKey)) {
        const cached = this.queryCache.get(cacheKey);
        if (Date.now() - cached.timestamp < this.cacheTimeout) {
          return cached.data;
        }
        this.queryCache.delete(cacheKey);
      }

      const result = await knex('exchange_rates')
        .select('rate', 'timestamp')
        .where('currency', currency)
        .orderBy('timestamp', 'desc')
        .first();

      // Cache result
      this.queryCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      this.secureLogger.error('Error getting latest exchange rate:', { currency, error: error.message });
      throw error;
    }
  }

  /**
   * Get user statistics with optimized query
   */
  async getUserStatistics(userId) {
    try {
      const cacheKey = `user_stats_${userId}`;
      
      // Check cache first
      if (this.queryCache.has(cacheKey)) {
        const cached = this.queryCache.get(cacheKey);
        if (Date.now() - cached.timestamp < this.cacheTimeout) {
          return cached.data;
        }
        this.queryCache.delete(cacheKey);
      }

      const [walletCount, transactionCount, totalVolume] = await Promise.all([
        // Wallet count
        knex('wallets')
          .count('* as count')
          .where('user_id', userId)
          .where('status', 'active')
          .first(),
        
        // Transaction count
        knex('crypto_transactions')
          .count('* as count')
          .where('user_id', userId)
          .first(),
        
        // Total volume
        knex('crypto_transactions')
          .sum('amount as total')
          .where('user_id', userId)
          .where('status', 'completed')
          .first()
      ]);

      const result = {
        walletCount: parseInt(walletCount.count),
        transactionCount: parseInt(transactionCount.count),
        totalVolume: parseFloat(totalVolume.total || 0)
      };

      // Cache result
      this.queryCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      this.secureLogger.error('Error getting user statistics:', { userId, error: error.message });
      throw error;
    }
  }

  /**
   * Get system statistics with optimized query
   */
  async getSystemStatistics() {
    try {
      const cacheKey = 'system_stats';
      
      // Check cache first
      if (this.queryCache.has(cacheKey)) {
        const cached = this.queryCache.get(cacheKey);
        if (Date.now() - cached.timestamp < this.cacheTimeout) {
          return cached.data;
        }
        this.queryCache.delete(cacheKey);
      }

      const [
        totalUsers,
        activeUsers,
        totalWallets,
        totalTransactions,
        totalVolume,
        pendingTransactions
      ] = await Promise.all([
        // Total users
        knex('users').count('* as count').first(),
        
        // Active users
        knex('users')
          .count('* as count')
          .where('is_active', true)
          .where('kyc_status', 'verified')
          .first(),
        
        // Total wallets
        knex('wallets')
          .count('* as count')
          .where('status', 'active')
          .first(),
        
        // Total transactions
        knex('crypto_transactions').count('* as count').first(),
        
        // Total volume
        knex('crypto_transactions')
          .sum('amount as total')
          .where('status', 'completed')
          .first(),
        
        // Pending transactions
        knex('crypto_transactions')
          .count('* as count')
          .where('status', 'pending')
          .first()
      ]);

      const result = {
        totalUsers: parseInt(totalUsers.count),
        activeUsers: parseInt(activeUsers.count),
        totalWallets: parseInt(totalWallets.count),
        totalTransactions: parseInt(totalTransactions.count),
        totalVolume: parseFloat(totalVolume.total || 0),
        pendingTransactions: parseInt(pendingTransactions.count)
      };

      // Cache result
      this.queryCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      this.secureLogger.error('Error getting system statistics:', { error: error.message });
      throw error;
    }
  }

  /**
   * Batch update wallet balances
   */
  async batchUpdateWalletBalances(updates) {
    try {
      const transaction = await knex.transaction();
      
      try {
        for (const update of updates) {
          await transaction('wallets')
            .where('id', update.walletId)
            .update({
              balance: update.balance,
              updated_at: new Date()
            });
        }
        
        await transaction.commit();
        
        this.secureLogger.info('Batch wallet balance update completed', {
          count: updates.length
        });

      } catch (error) {
        await transaction.rollback();
        throw error;
      }

    } catch (error) {
      this.secureLogger.error('Error batch updating wallet balances:', { error: error.message });
      throw error;
    }
  }

  /**
   * Get slow queries from database
   */
  async getSlowQueries(limit = 10) {
    try {
      const result = await knex.raw(`
        SELECT 
          query,
          calls,
          total_time,
          mean_time,
          rows
        FROM pg_stat_statements
        ORDER BY mean_time DESC
        LIMIT ?
      `, [limit]);

      return result.rows;

    } catch (error) {
      this.secureLogger.error('Error getting slow queries:', { error: error.message });
      throw error;
    }
  }

  /**
   * Analyze table statistics
   */
  async analyzeTableStatistics() {
    try {
      const tables = ['users', 'wallets', 'crypto_transactions', 'fiat_transactions', 'swap_transactions'];
      const results = {};

      for (const table of tables) {
        const stats = await knex.raw(`
          SELECT 
            schemaname,
            tablename,
            attname,
            n_distinct,
            correlation
          FROM pg_stats
          WHERE tablename = ?
        `, [table]);

        results[table] = stats.rows;
      }

      return results;

    } catch (error) {
      this.secureLogger.error('Error analyzing table statistics:', { error: error.message });
      throw error;
    }
  }

  /**
   * Clear query cache
   */
  clearQueryCache() {
    this.queryCache.clear();
    this.secureLogger.info('Query cache cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.queryCache.size,
      timeout: this.cacheTimeout,
      keys: Array.from(this.queryCache.keys())
    };
  }

  /**
   * Optimize database performance
   */
  async optimizeDatabase() {
    try {
      // Update table statistics
      await knex.raw('ANALYZE users');
      await knex.raw('ANALYZE wallets');
      await knex.raw('ANALYZE crypto_transactions');
      await knex.raw('ANALYZE fiat_transactions');
      await knex.raw('ANALYZE swap_transactions');
      await knex.raw('ANALYZE exchange_rates');
      await knex.raw('ANALYZE audit_logs');

      // Vacuum tables
      await knex.raw('VACUUM ANALYZE users');
      await knex.raw('VACUUM ANALYZE wallets');
      await knex.raw('VACUUM ANALYZE crypto_transactions');

      this.secureLogger.info('Database optimization completed');

    } catch (error) {
      this.secureLogger.error('Error optimizing database:', { error: error.message });
      throw error;
    }
  }
}

module.exports = DatabaseOptimizationService;
