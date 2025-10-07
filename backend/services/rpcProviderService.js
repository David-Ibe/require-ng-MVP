const { ethers } = require('ethers');
const logger = require('../utils/logger');

/**
 * RPC Provider Service with Failover Support
 * Provides robust blockchain connectivity with automatic failover
 */
class RPCProviderService {
  constructor() {
    this.providers = new Map();
    this.circuitBreakers = new Map();
    this.healthChecks = new Map();
    
    // RPC endpoint configurations with priority order
    this.rpcConfigs = {
      ethereum: [
        { url: process.env.ETHEREUM_RPC_URL || 'https://ethereum.publicnode.com', priority: 1, provider: 'publicnode' },
        { url: 'https://eth.llamarpc.com', priority: 2, provider: 'llamarpc' },
        { url: 'https://ethereum.publicnode.com', priority: 3, provider: 'publicnode' },
        { url: 'https://rpc.ankr.com/eth', priority: 4, provider: 'ankr' },
        { url: 'https://eth.drpc.org', priority: 5, provider: 'drpc' },
        { url: 'https://ethereum-rpc.publicnode.com', priority: 6, provider: 'publicnode' }
      ],
      
      bsc: [
        { url: process.env.BSC_RPC_URL || 'https://bsc.publicnode.com', priority: 1, provider: 'publicnode' },
        { url: 'https://bsc-dataseed1.binance.org/', priority: 2, provider: 'binance' },
        { url: 'https://bsc-dataseed2.binance.org/', priority: 3, provider: 'binance' },
        { url: 'https://bsc-dataseed3.binance.org/', priority: 4, provider: 'binance' },
        { url: 'https://rpc.ankr.com/bsc', priority: 5, provider: 'ankr' },
        { url: 'https://bsc.meowrpc.com', priority: 6, provider: 'meowrpc' }
      ],
      
      polygon: [
        { url: process.env.POLYGON_RPC_URL || 'https://polygon.publicnode.com', priority: 1, provider: 'publicnode' },
        { url: 'https://polygon-rpc.com/', priority: 2, provider: 'polygon' },
        { url: 'https://polygon.llamarpc.com', priority: 3, provider: 'llamarpc' },
        { url: 'https://rpc.ankr.com/polygon', priority: 4, provider: 'ankr' },
        { url: 'https://polygon.drpc.org', priority: 5, provider: 'drpc' },
        { url: 'https://polygon-mainnet.public.blastapi.io', priority: 6, provider: 'blastapi' }
      ],
      
      arbitrum: [
        { url: process.env.ARBITRUM_RPC_URL || 'https://arb1.arbitrum.io/rpc', priority: 1, provider: 'arbitrum' },
        { url: 'https://arbitrum.publicnode.com', priority: 2, provider: 'publicnode' },
        { url: 'https://rpc.ankr.com/arbitrum', priority: 3, provider: 'ankr' },
        { url: 'https://arbitrum.drpc.org', priority: 4, provider: 'drpc' }
      ],
      
      optimism: [
        { url: process.env.OPTIMISM_RPC_URL || 'https://mainnet.optimism.io', priority: 1, provider: 'optimism' },
        { url: 'https://optimism.publicnode.com', priority: 2, provider: 'publicnode' },
        { url: 'https://rpc.ankr.com/optimism', priority: 3, provider: 'ankr' },
        { url: 'https://optimism.drpc.org', priority: 4, provider: 'drpc' }
      ],
      
      solana: [
        { url: process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com', priority: 1, provider: 'solana' },
        { url: 'https://solana.publicnode.com', priority: 2, provider: 'publicnode' },
        { url: 'https://rpc.ankr.com/solana', priority: 3, provider: 'ankr' },
        { url: 'https://solana.drpc.org', priority: 4, provider: 'drpc' }
      ]
    };
    
    // Initialize providers and circuit breakers
    this.initializeProviders();
    this.startHealthChecks();
  }
  
  /**
   * Initialize providers for all networks
   */
  initializeProviders() {
    for (const [network, configs] of Object.entries(this.rpcConfigs)) {
      this.providers.set(network, []);
      this.circuitBreakers.set(network, []);
      
      // Create providers for each RPC endpoint
      configs.forEach((config, index) => {
        try {
          const provider = new ethers.JsonRpcProvider(config.url, undefined, {
            polling: true,
            pollingInterval: 4000
          });
          
          this.providers.get(network).push({
            provider,
            config,
            index,
            isHealthy: true,
            lastCheck: Date.now(),
            consecutiveFailures: 0
          });
          
          // Initialize circuit breaker
          this.circuitBreakers.get(network).push({
            state: 'CLOSED', // CLOSED, OPEN, HALF_OPEN
            failureCount: 0,
            lastFailureTime: null,
            successCount: 0,
            threshold: 3, // Open after 3 failures
            timeout: 30000, // 30 seconds timeout
            resetTimeout: 300000 // 5 minutes to try again
          });
          
          logger.info(`✅ Initialized ${network} RPC provider ${index + 1}: ${config.provider}`);
          
        } catch (error) {
          logger.error(`❌ Failed to initialize ${network} RPC provider ${index + 1}:`, error.message);
        }
      });
    }
  }
  
  /**
   * Get the best available provider for a network
   */
  getProvider(network, options = {}) {
    const { forcePrimary = false, retryCount = 0 } = options;
    
    const providers = this.providers.get(network);
    const circuitBreakers = this.circuitBreakers.get(network);
    
    if (!providers || providers.length === 0) {
      throw new Error(`No RPC providers configured for network: ${network}`);
    }
    
    // Find the best available provider
    for (let i = 0; i < providers.length; i++) {
      const providerInfo = providers[i];
      const circuitBreaker = circuitBreakers[i];
      
      // Skip if circuit breaker is open (unless forced)
      if (!forcePrimary && this.isCircuitBreakerOpen(circuitBreaker)) {
        continue;
      }
      
      // Skip if provider is marked as unhealthy
      if (!providerInfo.isHealthy) {
        continue;
      }
      
      // Return the first available provider
      return {
        provider: providerInfo.provider,
        providerInfo,
        circuitBreaker,
        index: i,
        network
      };
    }
    
    // If no healthy providers found, try the first one anyway
    logger.warn(`No healthy providers found for ${network}, using primary provider`);
    return {
      provider: providers[0].provider,
      providerInfo: providers[0],
      circuitBreaker: circuitBreakers[0],
      index: 0,
      network
    };
  }
  
  /**
   * Execute a provider operation with automatic failover
   */
  async executeWithFailover(network, operation, options = {}) {
    const { maxRetries = 3, timeout = 30000 } = options;
    let lastError;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const { provider, providerInfo, circuitBreaker, index } = this.getProvider(network, {
          forcePrimary: attempt === 0
        });
        
        // Execute operation with timeout
        const result = await Promise.race([
          operation(provider),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Operation timeout')), timeout)
          )
        ]);
        
        // Record success
        this.recordProviderSuccess(network, index);
        
        return result;
        
      } catch (error) {
        lastError = error;
        
        // Record failure
        const { index } = this.getProvider(network);
        this.recordProviderFailure(network, index, error);
        
        logger.warn(`Provider operation failed for ${network} (attempt ${attempt + 1}/${maxRetries}):`, error.message);
        
        // Wait before retry (exponential backoff)
        if (attempt < maxRetries - 1) {
          await this.delay(Math.pow(2, attempt) * 1000);
        }
      }
    }
    
    throw new Error(`All RPC providers failed for ${network}: ${lastError.message}`);
  }
  
  /**
   * Check if circuit breaker is open
   */
  isCircuitBreakerOpen(circuitBreaker) {
    const now = Date.now();
    
    switch (circuitBreaker.state) {
      case 'OPEN':
        if (now - circuitBreaker.lastFailureTime > circuitBreaker.resetTimeout) {
          circuitBreaker.state = 'HALF_OPEN';
          circuitBreaker.successCount = 0;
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
   * Record provider success
   */
  recordProviderSuccess(network, providerIndex) {
    const providerInfo = this.providers.get(network)[providerIndex];
    const circuitBreaker = this.circuitBreakers.get(network)[providerIndex];
    
    if (providerInfo) {
      providerInfo.isHealthy = true;
      providerInfo.lastCheck = Date.now();
      providerInfo.consecutiveFailures = 0;
    }
    
    if (circuitBreaker) {
      circuitBreaker.failureCount = 0;
      circuitBreaker.successCount++;
      
      if (circuitBreaker.state === 'HALF_OPEN' && circuitBreaker.successCount >= 2) {
        circuitBreaker.state = 'CLOSED';
        logger.info(`Circuit breaker for ${network} provider ${providerIndex} is now CLOSED`);
      }
    }
  }
  
  /**
   * Record provider failure
   */
  recordProviderFailure(network, providerIndex, error) {
    const providerInfo = this.providers.get(network)[providerIndex];
    const circuitBreaker = this.circuitBreakers.get(network)[providerIndex];
    
    if (providerInfo) {
      providerInfo.consecutiveFailures++;
      providerInfo.lastCheck = Date.now();
      
      // Mark as unhealthy after 3 consecutive failures
      if (providerInfo.consecutiveFailures >= 3) {
        providerInfo.isHealthy = false;
        logger.warn(`Marked ${network} provider ${providerIndex} as unhealthy`);
      }
    }
    
    if (circuitBreaker) {
      circuitBreaker.failureCount++;
      circuitBreaker.lastFailureTime = Date.now();
      
      if (circuitBreaker.failureCount >= circuitBreaker.threshold) {
        circuitBreaker.state = 'OPEN';
        logger.warn(`Circuit breaker for ${network} provider ${providerIndex} is now OPEN`);
      }
    }
  }
  
  /**
   * Start health checks for all providers
   */
  startHealthChecks() {
    // Run health checks every 2 minutes
    setInterval(() => {
      this.performHealthChecks();
    }, 2 * 60 * 1000);
    
    // Initial health check
    setTimeout(() => {
      this.performHealthChecks();
    }, 5000);
  }
  
  /**
   * Perform health checks on all providers
   */
  async performHealthChecks() {
    for (const [network, providers] of this.providers) {
      for (let i = 0; i < providers.length; i++) {
        const providerInfo = providers[i];
        
        try {
          // Simple health check - get latest block number
          const blockNumber = await Promise.race([
            providerInfo.provider.getBlockNumber(),
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error('Health check timeout')), 10000)
            )
          ]);
          
          // Health check passed
          this.recordProviderSuccess(network, i);
          logger.debug(`Health check passed for ${network} provider ${i + 1}: block ${blockNumber}`);
          
        } catch (error) {
          // Health check failed
          this.recordProviderFailure(network, i, error);
          logger.warn(`Health check failed for ${network} provider ${i + 1}:`, error.message);
        }
      }
    }
  }
  
  /**
   * Get provider status for monitoring
   */
  getProviderStatus() {
    const status = {};
    
    for (const [network, providers] of this.providers) {
      const circuitBreakers = this.circuitBreakers.get(network);
      
      status[network] = {
        totalProviders: providers.length,
        healthyProviders: providers.filter(p => p.isHealthy).length,
        providers: providers.map((provider, index) => ({
          index: index + 1,
          provider: provider.config.provider,
          url: provider.config.url.substring(0, 50) + '...',
          isHealthy: provider.isHealthy,
          consecutiveFailures: provider.consecutiveFailures,
          lastCheck: provider.lastCheck,
          circuitBreakerState: circuitBreakers[index]?.state || 'UNKNOWN'
        }))
      };
    }
    
    return status;
  }
  
  /**
   * Force health check for a specific network
   */
  async forceHealthCheck(network) {
    const providers = this.providers.get(network);
    if (!providers) {
      throw new Error(`Network ${network} not found`);
    }
    
    for (let i = 0; i < providers.length; i++) {
      await this.performHealthChecks();
    }
    
    return this.getProviderStatus()[network];
  }
  
  /**
   * Reset circuit breaker for a specific provider
   */
  resetCircuitBreaker(network, providerIndex) {
    const circuitBreaker = this.circuitBreakers.get(network)?.[providerIndex];
    if (circuitBreaker) {
      circuitBreaker.state = 'CLOSED';
      circuitBreaker.failureCount = 0;
      circuitBreaker.successCount = 0;
      circuitBreaker.lastFailureTime = null;
      logger.info(`Reset circuit breaker for ${network} provider ${providerIndex + 1}`);
    }
  }
  
  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Get network-specific provider methods
   */
  getEthereumProvider() {
    return this.getProvider('ethereum').provider;
  }
  
  getBSCProvider() {
    return this.getProvider('bsc').provider;
  }
  
  getPolygonProvider() {
    return this.getProvider('polygon').provider;
  }
  
  getArbitrumProvider() {
    return this.getProvider('arbitrum').provider;
  }
  
  getOptimismProvider() {
    return this.getProvider('optimism').provider;
  }
  
  getSolanaProvider() {
    return this.getProvider('solana').provider;
  }
}

module.exports = new RPCProviderService();
