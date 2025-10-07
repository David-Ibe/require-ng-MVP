const { ethers } = require('ethers');
const logger = require('../utils/logger');

/**
 * Simplified RPC Provider Service
 * Uses only reliable endpoints to prevent connection failures
 */
class SimpleRPCProvider {
  constructor() {
    this.providers = {};
    this.initialized = false;
  }

  async initialize() {
    try {
      logger.info('🚀 Initializing simplified RPC providers...');
      
      // Use only the most reliable endpoints
      this.providers.ethereum = new ethers.JsonRpcProvider('https://eth.llamarpc.com');
      this.providers.bsc = new ethers.JsonRpcProvider('https://bsc-dataseed1.binance.org');
      this.providers.polygon = new ethers.JsonRpcProvider('https://polygon-rpc.com');
      
      // Test connections
      await this.testProvider(this.providers.ethereum, 'Ethereum');
      await this.testProvider(this.providers.bsc, 'BSC');
      await this.testProvider(this.providers.polygon, 'Polygon');
      
      this.initialized = true;
      logger.info('✅ Simplified RPC providers initialized successfully');
      
    } catch (error) {
      logger.error('❌ Failed to initialize simplified RPC providers:', error.message);
      // Continue with basic functionality even if RPC fails
      this.initialized = false;
    }
  }

  async testProvider(provider, name) {
    try {
      const blockNumber = await Promise.race([
        provider.getBlockNumber(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
      ]);
      logger.info(`✅ ${name} provider connected - Block: ${blockNumber}`);
      return true;
    } catch (error) {
      logger.warn(`⚠️ ${name} provider test failed: ${error.message}`);
      return false;
    }
  }

  getEthereumProvider() {
    return this.providers.ethereum;
  }

  getBSCProvider() {
    return this.providers.bsc;
  }

  getPolygonProvider() {
    return this.providers.polygon;
  }

  isInitialized() {
    return this.initialized;
  }
}

module.exports = new SimpleRPCProvider();
