const NodeCache = require('node-cache');
const logger = require('../utils/logger');
const SecureLoggingService = require('./secureLoggingService');

/**
 * Caching Service
 * Provides multi-level caching with Redis and in-memory options
 */
class CachingService {
  constructor() {
    this.secureLogger = new SecureLoggingService();
    this.memoryCache = new NodeCache({
      stdTTL: 300, // 5 minutes default TTL
      checkperiod: 120, // Check for expired keys every 2 minutes
      useClones: false, // Don't clone objects for better performance
      maxKeys: 10000 // Maximum number of keys
    });
    
    this.redisClient = null;
    this.redisEnabled = false;
    
    // Cache statistics
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      errors: 0
    };
    
    // Initialize Redis if available
    this.initializeRedis();
    
    // Set up cache event listeners
    this.setupEventListeners();
  }

  /**
   * Initialize Redis connection
   */
  async initializeRedis() {
    try {
      if (process.env.REDIS_URL || process.env.REDIS_HOST) {
        const redis = require('redis');
        
        const redisConfig = {
          url: process.env.REDIS_URL,
          host: process.env.REDIS_HOST || 'localhost',
          port: process.env.REDIS_PORT || 6379,
          password: process.env.REDIS_PASSWORD,
          retry_strategy: (options) => {
            if (options.error && options.error.code === 'ECONNREFUSED') {
              logger.warn('Redis connection refused, falling back to memory cache');
              return undefined;
            }
            if (options.total_retry_time > 1000 * 60 * 60) {
              logger.error('Redis retry time exhausted');
              return undefined;
            }
            if (options.attempt > 10) {
              logger.error('Redis max retry attempts reached');
              return undefined;
            }
            return Math.min(options.attempt * 100, 3000);
          }
        };

        this.redisClient = redis.createClient(redisConfig);
        
        this.redisClient.on('error', (error) => {
          logger.error('Redis error:', error);
          this.redisEnabled = false;
          this.stats.errors++;
        });
        
        this.redisClient.on('connect', () => {
          logger.info('Redis connected successfully');
          this.redisEnabled = true;
        });
        
        this.redisClient.on('disconnect', () => {
          logger.warn('Redis disconnected, falling back to memory cache');
          this.redisEnabled = false;
        });
        
        await this.redisClient.connect();
        
      } else {
        logger.info('Redis not configured, using memory cache only');
      }
    } catch (error) {
      logger.error('Failed to initialize Redis:', error);
      this.redisEnabled = false;
    }
  }

  /**
   * Set up cache event listeners
   */
  setupEventListeners() {
    this.memoryCache.on('set', (key, value) => {
      this.stats.sets++;
      this.secureLogger.debug('Cache set', { key: key.substring(0, 20) + '...' });
    });
    
    this.memoryCache.on('del', (key, value) => {
      this.stats.deletes++;
      this.secureLogger.debug('Cache delete', { key: key.substring(0, 20) + '...' });
    });
    
    this.memoryCache.on('expired', (key, value) => {
      this.secureLogger.debug('Cache expired', { key: key.substring(0, 20) + '...' });
    });
  }

  /**
   * Get value from cache
   */
  async get(key, options = {}) {
    try {
      const { useRedis = true, useMemory = true } = options;
      
      // Try Redis first if enabled
      if (useRedis && this.redisEnabled && this.redisClient) {
        try {
          const value = await this.redisClient.get(key);
          if (value !== null) {
            this.stats.hits++;
            this.secureLogger.debug('Cache hit (Redis)', { key: key.substring(0, 20) + '...' });
            return JSON.parse(value);
          }
        } catch (error) {
          logger.error('Redis get error:', error);
          this.stats.errors++;
        }
      }
      
      // Try memory cache
      if (useMemory) {
        const value = this.memoryCache.get(key);
        if (value !== undefined) {
          this.stats.hits++;
          this.secureLogger.debug('Cache hit (Memory)', { key: key.substring(0, 20) + '...' });
          return value;
        }
      }
      
      this.stats.misses++;
      this.secureLogger.debug('Cache miss', { key: key.substring(0, 20) + '...' });
      return null;
      
    } catch (error) {
      this.stats.errors++;
      this.secureLogger.error('Cache get error:', { key, error: error.message });
      return null;
    }
  }

  /**
   * Set value in cache
   */
  async set(key, value, ttl = 300, options = {}) {
    try {
      const { useRedis = true, useMemory = true } = options;
      
      // Set in Redis if enabled
      if (useRedis && this.redisEnabled && this.redisClient) {
        try {
          await this.redisClient.setEx(key, ttl, JSON.stringify(value));
        } catch (error) {
          logger.error('Redis set error:', error);
          this.stats.errors++;
        }
      }
      
      // Set in memory cache
      if (useMemory) {
        this.memoryCache.set(key, value, ttl);
      }
      
      this.stats.sets++;
      this.secureLogger.debug('Cache set', { key: key.substring(0, 20) + '...', ttl });
      
    } catch (error) {
      this.stats.errors++;
      this.secureLogger.error('Cache set error:', { key, error: error.message });
    }
  }

  /**
   * Delete value from cache
   */
  async delete(key, options = {}) {
    try {
      const { useRedis = true, useMemory = true } = options;
      
      // Delete from Redis if enabled
      if (useRedis && this.redisEnabled && this.redisClient) {
        try {
          await this.redisClient.del(key);
        } catch (error) {
          logger.error('Redis delete error:', error);
          this.stats.errors++;
        }
      }
      
      // Delete from memory cache
      if (useMemory) {
        this.memoryCache.del(key);
      }
      
      this.stats.deletes++;
      this.secureLogger.debug('Cache delete', { key: key.substring(0, 20) + '...' });
      
    } catch (error) {
      this.stats.errors++;
      this.secureLogger.error('Cache delete error:', { key, error: error.message });
    }
  }

  /**
   * Get or set pattern - get from cache or compute and cache
   */
  async getOrSet(key, computeFunction, ttl = 300, options = {}) {
    try {
      // Try to get from cache first
      let value = await this.get(key, options);
      
      if (value === null) {
        // Compute value if not in cache
        value = await computeFunction();
        
        // Cache the computed value
        if (value !== null && value !== undefined) {
          await this.set(key, value, ttl, options);
        }
      }
      
      return value;
      
    } catch (error) {
      this.stats.errors++;
      this.secureLogger.error('Cache getOrSet error:', { key, error: error.message });
      return null;
    }
  }

  /**
   * Clear all cache
   */
  async clear(options = {}) {
    try {
      const { useRedis = true, useMemory = true } = options;
      
      // Clear Redis if enabled
      if (useRedis && this.redisEnabled && this.redisClient) {
        try {
          await this.redisClient.flushAll();
        } catch (error) {
          logger.error('Redis clear error:', error);
          this.stats.errors++;
        }
      }
      
      // Clear memory cache
      if (useMemory) {
        this.memoryCache.flushAll();
      }
      
      this.secureLogger.info('Cache cleared');
      
    } catch (error) {
      this.stats.errors++;
      this.secureLogger.error('Cache clear error:', { error: error.message });
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const hitRate = this.stats.hits + this.stats.misses > 0 
      ? (this.stats.hits / (this.stats.hits + this.stats.misses) * 100).toFixed(2)
      : 0;
    
    return {
      ...this.stats,
      hitRate: `${hitRate}%`,
      memoryKeys: this.memoryCache.keys().length,
      redisEnabled: this.redisEnabled,
      memoryStats: this.memoryCache.getStats()
    };
  }

  /**
   * Cache user data
   */
  async cacheUser(userId, userData, ttl = 600) {
    const key = `user:${userId}`;
    await this.set(key, userData, ttl);
  }

  /**
   * Get cached user data
   */
  async getCachedUser(userId) {
    const key = `user:${userId}`;
    return await this.get(key);
  }

  /**
   * Cache wallet data
   */
  async cacheWallet(userId, cryptoType, walletData, ttl = 300) {
    const key = `wallet:${userId}:${cryptoType}`;
    await this.set(key, walletData, ttl);
  }

  /**
   * Get cached wallet data
   */
  async getCachedWallet(userId, cryptoType) {
    const key = `wallet:${userId}:${cryptoType}`;
    return await this.get(key);
  }

  /**
   * Cache exchange rates
   */
  async cacheExchangeRates(rates, ttl = 60) {
    const key = 'exchange_rates:latest';
    await this.set(key, rates, ttl);
  }

  /**
   * Get cached exchange rates
   */
  async getCachedExchangeRates() {
    const key = 'exchange_rates:latest';
    return await this.get(key);
  }

  /**
   * Cache transaction data
   */
  async cacheTransaction(transactionId, transactionData, ttl = 1800) {
    const key = `transaction:${transactionId}`;
    await this.set(key, transactionData, ttl);
  }

  /**
   * Get cached transaction data
   */
  async getCachedTransaction(transactionId) {
    const key = `transaction:${transactionId}`;
    return await this.get(key);
  }

  /**
   * Cache user transactions list
   */
  async cacheUserTransactions(userId, transactions, ttl = 300) {
    const key = `user_transactions:${userId}`;
    await this.set(key, transactions, ttl);
  }

  /**
   * Get cached user transactions
   */
  async getCachedUserTransactions(userId) {
    const key = `user_transactions:${userId}`;
    return await this.get(key);
  }

  /**
   * Cache blockchain data
   */
  async cacheBlockchainData(network, data, ttl = 60) {
    const key = `blockchain:${network}`;
    await this.set(key, data, ttl);
  }

  /**
   * Get cached blockchain data
   */
  async getCachedBlockchainData(network) {
    const key = `blockchain:${network}`;
    return await this.get(key);
  }

  /**
   * Invalidate user-related cache
   */
  async invalidateUserCache(userId) {
    const patterns = [
      `user:${userId}`,
      `wallet:${userId}:*`,
      `user_transactions:${userId}`
    ];
    
    for (const pattern of patterns) {
      if (pattern.includes('*')) {
        // Handle wildcard patterns
        const keys = this.memoryCache.keys();
        const matchingKeys = keys.filter(key => key.startsWith(pattern.replace('*', '')));
        
        for (const key of matchingKeys) {
          await this.delete(key, { useMemory: true, useRedis: false });
        }
        
        // For Redis, we'd need to use SCAN with pattern matching
        if (this.redisEnabled && this.redisClient) {
          try {
            const keys = await this.redisClient.keys(pattern);
            if (keys.length > 0) {
              await this.redisClient.del(keys);
            }
          } catch (error) {
            logger.error('Redis pattern delete error:', error);
          }
        }
      } else {
        await this.delete(pattern);
      }
    }
  }

  /**
   * Invalidate wallet cache
   */
  async invalidateWalletCache(userId, cryptoType) {
    const key = `wallet:${userId}:${cryptoType}`;
    await this.delete(key);
  }

  /**
   * Invalidate transaction cache
   */
  async invalidateTransactionCache(transactionId) {
    const key = `transaction:${transactionId}`;
    await this.delete(key);
  }

  /**
   * Warm up cache with frequently accessed data
   */
  async warmUpCache() {
    try {
      this.secureLogger.info('Starting cache warm-up...');
      
      // Warm up exchange rates
      const ExchangeRateService = require('./exchange-rates');
      const rates = await ExchangeRateService.getLiveRates();
      if (rates) {
        await this.cacheExchangeRates(rates, 60);
      }
      
      // Warm up blockchain data
      const blockchainService = require('./blockchainService');
      const networks = ['ethereum', 'bsc', 'polygon', 'arbitrum', 'optimism'];
      
      for (const network of networks) {
        try {
          const data = await blockchainService.getNetworkStats(network);
          if (data) {
            await this.cacheBlockchainData(network, data, 60);
          }
        } catch (error) {
          logger.error(`Failed to warm up ${network} data:`, error);
        }
      }
      
      this.secureLogger.info('Cache warm-up completed');
      
    } catch (error) {
      this.secureLogger.error('Cache warm-up failed:', { error: error.message });
    }
  }

  /**
   * Close cache connections
   */
  async close() {
    try {
      if (this.redisClient) {
        await this.redisClient.quit();
      }
      
      this.memoryCache.close();
      
      this.secureLogger.info('Cache connections closed');
      
    } catch (error) {
      this.secureLogger.error('Error closing cache connections:', { error: error.message });
    }
  }
}

module.exports = CachingService;
