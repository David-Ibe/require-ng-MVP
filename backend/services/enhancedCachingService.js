const CachingService = require('./cachingService');
const logger = require('../utils/logger');

/**
 * Enhanced Caching Service
 * Production-ready caching layer with intelligent rate limiting and fallback strategies
 */
class EnhancedCachingService extends CachingService {
  constructor() {
    super();
    
    // Enhanced cache configuration for production
    this.cacheConfig = {
      // Exchange rates - shorter TTL for accuracy
      exchangeRates: {
        ttl: 60, // 1 minute
        fallbackTtl: 300, // 5 minutes for fallback
        maxRetries: 3,
        retryDelay: 1000 // 1 second
      },
      
      // Wallet balances - medium TTL for blockchain data
      walletBalances: {
        ttl: 30, // 30 seconds
        fallbackTtl: 120, // 2 minutes for fallback
        maxRetries: 2,
        retryDelay: 500
      },
      
      // Blockchain data - longer TTL for network info
      blockchainData: {
        ttl: 180, // 3 minutes
        fallbackTtl: 600, // 10 minutes for fallback
        maxRetries: 2,
        retryDelay: 1000
      },
      
      // User data - longer TTL for relatively static data
      userData: {
        ttl: 600, // 10 minutes
        fallbackTtl: 1800, // 30 minutes for fallback
        maxRetries: 1,
        retryDelay: 200
      },
      
      // Transaction data - medium TTL for recent transactions
      transactionData: {
        ttl: 120, // 2 minutes
        fallbackTtl: 300, // 5 minutes for fallback
        maxRetries: 2,
        retryDelay: 500
      }
    };
    
    // Rate limiting tracking
    this.rateLimitTracker = new Map();
    
    // Circuit breaker for external APIs
    this.circuitBreakers = new Map();
    
    // Initialize circuit breakers
    this.initializeCircuitBreakers();
  }
  
  /**
   * Initialize circuit breakers for external APIs
   */
  initializeCircuitBreakers() {
    const apis = ['coingecko', 'exchangerate', 'infura', 'alchemy'];
    
    apis.forEach(api => {
      this.circuitBreakers.set(api, {
        state: 'CLOSED', // CLOSED, OPEN, HALF_OPEN
        failureCount: 0,
        lastFailureTime: null,
        successCount: 0,
        threshold: 5, // Open after 5 failures
        timeout: 60000, // 1 minute timeout
        resetTimeout: 300000 // 5 minutes to try again
      });
    });
  }
  
  /**
   * Check if circuit breaker allows requests
   */
  isCircuitBreakerOpen(apiName) {
    const breaker = this.circuitBreakers.get(apiName);
    if (!breaker) return false;
    
    const now = Date.now();
    
    switch (breaker.state) {
      case 'OPEN':
        if (now - breaker.lastFailureTime > breaker.resetTimeout) {
          breaker.state = 'HALF_OPEN';
          breaker.successCount = 0;
          return false; // Allow request
        }
        return true; // Block request
        
      case 'HALF_OPEN':
        return false; // Allow request
        
      case 'CLOSED':
      default:
        return false; // Allow request
    }
  }
  
  /**
   * Record API success
   */
  recordApiSuccess(apiName) {
    const breaker = this.circuitBreakers.get(apiName);
    if (!breaker) return;
    
    breaker.failureCount = 0;
    breaker.successCount++;
    
    if (breaker.state === 'HALF_OPEN' && breaker.successCount >= 3) {
      breaker.state = 'CLOSED';
      logger.info(`Circuit breaker for ${apiName} is now CLOSED`);
    }
  }
  
  /**
   * Record API failure
   */
  recordApiFailure(apiName) {
    const breaker = this.circuitBreakers.get(apiName);
    if (!breaker) return;
    
    breaker.failureCount++;
    breaker.lastFailureTime = Date.now();
    
    if (breaker.failureCount >= breaker.threshold) {
      breaker.state = 'OPEN';
      logger.warn(`Circuit breaker for ${apiName} is now OPEN`);
    }
  }
  
  /**
   * Enhanced exchange rates caching with rate limiting protection
   */
  async getExchangeRates(forceRefresh = false) {
    const cacheKey = 'exchange_rates:live';
    const config = this.cacheConfig.exchangeRates;
    
    try {
      // Check circuit breaker
      if (this.isCircuitBreakerOpen('coingecko') && this.isCircuitBreakerOpen('exchangerate')) {
        logger.warn('All exchange rate APIs are circuit breaker OPEN, using cached data');
        const cached = await this.get(cacheKey);
        if (cached) {
          return { ...cached, fromCache: true, circuitBreakerActive: true };
        }
      }
      
      // Try to get from cache first
      if (!forceRefresh) {
        const cached = await this.get(cacheKey);
        if (cached) {
          return { ...cached, fromCache: true };
        }
      }
      
      // Fetch fresh data with retry logic
      const freshData = await this.fetchExchangeRatesWithRetry(config);
      
      if (freshData) {
        // Cache the fresh data
        await this.set(cacheKey, freshData, config.ttl);
        
        // Also cache as fallback with longer TTL
        await this.set(`${cacheKey}:fallback`, freshData, config.fallbackTtl);
        
        return { ...freshData, fromCache: false };
      }
      
      // If fresh fetch failed, try fallback cache
      const fallbackData = await this.get(`${cacheKey}:fallback`);
      if (fallbackData) {
        logger.warn('Using fallback exchange rates from cache');
        return { ...fallbackData, fromCache: true, isFallback: true };
      }
      
      throw new Error('No exchange rates available');
      
    } catch (error) {
      logger.error('Error getting exchange rates:', error);
      
      // Return static fallback rates
      return this.getStaticExchangeRates();
    }
  }
  
  /**
   * Fetch exchange rates with retry logic
   */
  async fetchExchangeRatesWithRetry(config) {
    let lastError;
    
    for (let attempt = 1; attempt <= config.maxRetries; attempt++) {
      try {
        const ExchangeRateService = require('./exchange-rates');
        const rates = await ExchangeRateService.fetchAllLiveRates();
        
        // Record success for circuit breakers
        this.recordApiSuccess('coingecko');
        this.recordApiSuccess('exchangerate');
        
        return rates;
        
      } catch (error) {
        lastError = error;
        
        // Record failure for circuit breakers
        if (error.message.includes('coingecko') || error.message.includes('429')) {
          this.recordApiFailure('coingecko');
        }
        if (error.message.includes('exchangerate')) {
          this.recordApiFailure('exchangerate');
        }
        
        logger.warn(`Exchange rates fetch attempt ${attempt} failed:`, error.message);
        
        if (attempt < config.maxRetries) {
          await this.delay(config.retryDelay * attempt);
        }
      }
    }
    
    throw lastError;
  }
  
  /**
   * Enhanced wallet balance caching
   */
  async getWalletBalance(userId, cryptoType, forceRefresh = false) {
    const cacheKey = `wallet_balance:${userId}:${cryptoType}`;
    const config = this.cacheConfig.walletBalances;
    
    try {
      // Try cache first
      if (!forceRefresh) {
        const cached = await this.get(cacheKey);
        if (cached) {
          return { ...cached, fromCache: true };
        }
      }
      
      // Fetch fresh balance
      const WalletService = require('./walletService');
      const balance = await WalletService.getWalletBalanceWithConversion(userId, cryptoType);
      
      if (balance) {
        // Cache the balance
        await this.set(cacheKey, balance, config.ttl);
        
        return { ...balance, fromCache: false };
      }
      
      throw new Error('Failed to fetch wallet balance');
      
    } catch (error) {
      logger.error(`Error getting wallet balance for ${cryptoType}:`, error);
      
      // Try fallback cache
      const fallbackBalance = await this.get(`${cacheKey}:fallback`);
      if (fallbackBalance) {
        return { ...fallbackBalance, fromCache: true, isFallback: true };
      }
      
      throw error;
    }
  }
  
  /**
   * Enhanced blockchain data caching
   */
  async getBlockchainData(network, forceRefresh = false) {
    const cacheKey = `blockchain_data:${network}`;
    const config = this.cacheConfig.blockchainData;
    
    try {
      // Try cache first
      if (!forceRefresh) {
        const cached = await this.get(cacheKey);
        if (cached) {
          return { ...cached, fromCache: true };
        }
      }
      
      // Fetch fresh data
      const BlockchainService = require('./blockchainService');
      const data = await BlockchainService.getNetworkStats(network);
      
      if (data) {
        // Cache the data
        await this.set(cacheKey, data, config.ttl);
        
        return { ...data, fromCache: false };
      }
      
      throw new Error('Failed to fetch blockchain data');
      
    } catch (error) {
      logger.error(`Error getting blockchain data for ${network}:`, error);
      
      // Try fallback cache
      const fallbackData = await this.get(`${cacheKey}:fallback`);
      if (fallbackData) {
        return { ...fallbackData, fromCache: true, isFallback: true };
      }
      
      throw error;
    }
  }
  
  /**
   * Cache user portfolio data
   */
  async cacheUserPortfolio(userId, portfolioData, ttl = 300) {
    const cacheKey = `user_portfolio:${userId}`;
    await this.set(cacheKey, portfolioData, ttl);
  }
  
  /**
   * Get cached user portfolio
   */
  async getCachedUserPortfolio(userId) {
    const cacheKey = `user_portfolio:${userId}`;
    return await this.get(cacheKey);
  }
  
  /**
   * Cache swap rates with intelligent TTL
   */
  async cacheSwapRate(fromCurrency, toCurrency, rateData, ttl = 60) {
    const cacheKey = `swap_rate:${fromCurrency}:${toCurrency}`;
    await this.set(cacheKey, rateData, ttl);
  }
  
  /**
   * Get cached swap rate
   */
  async getCachedSwapRate(fromCurrency, toCurrency) {
    const cacheKey = `swap_rate:${fromCurrency}:${toCurrency}`;
    return await this.get(cacheKey);
  }
  
  /**
   * Cache transaction data
   */
  async cacheTransactionData(transactionId, transactionData, ttl = 300) {
    const cacheKey = `transaction:${transactionId}`;
    await this.set(cacheKey, transactionData, ttl);
  }
  
  /**
   * Get cached transaction data
   */
  async getCachedTransactionData(transactionId) {
    const cacheKey = `transaction:${transactionId}`;
    return await this.get(cacheKey);
  }
  
  /**
   * Static fallback exchange rates
   */
  getStaticExchangeRates() {
    return {
      fiat: {
        USD: 1,
        NGN: 1600,
        EUR: 0.85,
        GBP: 0.75,
        JPY: 150,
        CAD: 1.35,
        AUD: 1.50,
        CHF: 0.90,
        CNY: 7.20,
        INR: 83,
        BRL: 5.00
      },
      crypto: {
        BTC: { USD: 85000, NGN: 85000 * 1600, change_24h: 0 },
        ETH: { USD: 2800, NGN: 2800 * 1600, change_24h: 0 },
        USDT: { USD: 1.0, NGN: 1600, change_24h: 0 },
        USDC: { USD: 1.0, NGN: 1600, change_24h: 0 },
        BNB: { USD: 300, NGN: 300 * 1600, change_24h: 0 },
        ADA: { USD: 0.45, NGN: 0.45 * 1600, change_24h: 0 },
        SOL: { USD: 95, NGN: 95 * 1600, change_24h: 0 },
        DOT: { USD: 6.5, NGN: 6.5 * 1600, change_24h: 0 },
        TRX: { USD: 0.08, NGN: 0.08 * 1600, change_24h: 0 },
        XLM: { USD: 0.12, NGN: 0.12 * 1600, change_24h: 0 },
        XRP: { USD: 2.15, NGN: 2.15 * 1600, change_24h: 0 }
      },
      timestamp: new Date(),
      isStatic: true,
      fromCache: true
    };
  }
  
  /**
   * Invalidate all user-related cache
   */
  async invalidateUserCache(userId) {
    const patterns = [
      `user:${userId}`,
      `wallet:${userId}:*`,
      `wallet_balance:${userId}:*`,
      `user_transactions:${userId}`,
      `user_portfolio:${userId}`,
      `transaction:*:${userId}`
    ];
    
    for (const pattern of patterns) {
      try {
        if (pattern.includes('*')) {
          // Handle wildcard patterns for memory cache
          const keys = this.memoryCache.keys();
          const matchingKeys = keys.filter(key => key.includes(pattern.replace('*', '')));
          
          for (const key of matchingKeys) {
            await this.delete(key, { useMemory: true, useRedis: false });
          }
          
          // Handle Redis wildcard patterns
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
      } catch (error) {
        logger.error(`Error invalidating cache pattern ${pattern}:`, error);
      }
    }
  }
  
  /**
   * Warm up cache with critical data
   */
  async warmUpCache() {
    try {
      logger.info('Starting enhanced cache warm-up...');
      
      // Warm up exchange rates
      try {
        const rates = await this.getExchangeRates(true);
        if (rates) {
          logger.info('Exchange rates cache warmed up successfully');
        }
      } catch (error) {
        logger.warn('Failed to warm up exchange rates:', error.message);
      }
      
      // Warm up blockchain data for major networks
      const networks = ['ethereum', 'bsc', 'polygon', 'bitcoin', 'tron'];
      for (const network of networks) {
        try {
          await this.getBlockchainData(network, true);
          logger.info(`Blockchain data for ${network} warmed up successfully`);
        } catch (error) {
          logger.warn(`Failed to warm up ${network} data:`, error.message);
        }
      }
      
      logger.info('Enhanced cache warm-up completed');
      
    } catch (error) {
      logger.error('Enhanced cache warm-up failed:', error);
    }
  }
  
  /**
   * Get enhanced cache statistics
   */
  getEnhancedStats() {
    const baseStats = this.getStats();
    const circuitBreakerStats = {};
    
    for (const [api, breaker] of this.circuitBreakers) {
      circuitBreakerStats[api] = {
        state: breaker.state,
        failureCount: breaker.failureCount,
        successCount: breaker.successCount,
        lastFailureTime: breaker.lastFailureTime
      };
    }
    
    return {
      ...baseStats,
      circuitBreakers: circuitBreakerStats,
      rateLimitTracker: Object.fromEntries(this.rateLimitTracker)
    };
  }
  
  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new EnhancedCachingService();
