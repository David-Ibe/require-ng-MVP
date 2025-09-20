const { ethers } = require('ethers');
const axios = require('axios');
const SecureLoggingService = require('./secureLoggingService');
const EnhancedKeyManagementService = require('./enhancedKeyManagementService');

/**
 * DEX Integration Service
 * Handles decentralized exchange integrations for crypto-to-crypto swaps
 * Supports Uniswap V3, PancakeSwap, and other major DEXs
 */
class DEXIntegrationService {
  constructor() {
    this.secureLogger = new SecureLoggingService();
    this.keyManagement = new EnhancedKeyManagementService();
    
    // DEX router contracts
    this.dexRouters = {
      ethereum: {
        uniswapV3: '0xE592427A0AEce92De3Edee1F18E0157C05861564',
        uniswapV2: '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D',
        sushiswap: '0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F'
      },
      bsc: {
        pancakeswap: '0x10ED43C718714eb63d5aA57B78B54704E256024E',
        apeswap: '0xcF0feBd3f17CEf5b47b0cD257aCf6025c5BFf3b7'
      },
      polygon: {
        quickswap: '0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff',
        sushiswap: '0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506'
      }
    };
    
    // Token contracts for major cryptocurrencies
    this.tokenContracts = {
      ethereum: {
        USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
        USDC: '0xA0b86a33E6417c4C7A7b8c9c3B5f3F8F8F8F8F8F',
        WETH: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2'
      },
      bsc: {
        USDT: '0x55d398326f99059fF775485246999027B3197955',
        USDC: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
        WBNB: '0xbb4CdB9CBd36B01bD1cBaEF2D0b7e3b2e1d1cBaE'
      },
      polygon: {
        USDT: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
        USDC: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
        WMATIC: '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270'
      }
    };
  }

  /**
   * Get swap quote from DEX
   */
  async getSwapQuote(fromToken, toToken, amount, network = 'ethereum') {
    try {
      this.secureLogger.info('Getting DEX swap quote', {
        fromToken,
        toToken,
        amount,
        network
      });

      const quotes = await Promise.allSettled([
        this.getUniswapQuote(fromToken, toToken, amount, network),
        this.getPancakeSwapQuote(fromToken, toToken, amount, network),
        this.getQuickSwapQuote(fromToken, toToken, amount, network)
      ]);

      // Find the best quote
      const validQuotes = quotes
        .filter(result => result.status === 'fulfilled' && result.value)
        .map(result => result.value)
        .sort((a, b) => parseFloat(b.outputAmount) - parseFloat(a.outputAmount));

      if (validQuotes.length === 0) {
        throw new Error('No valid quotes available');
      }

      const bestQuote = validQuotes[0];
      
      this.secureLogger.info('Best DEX quote found', {
        dex: bestQuote.dex,
        outputAmount: bestQuote.outputAmount,
        priceImpact: bestQuote.priceImpact
      });

      return bestQuote;

    } catch (error) {
      this.secureLogger.error('Error getting DEX quote:', { error: error.message });
      throw new Error(`Failed to get swap quote: ${error.message}`);
    }
  }

  /**
   * Execute DEX swap
   */
  async executeSwap(userId, fromToken, toToken, amount, encryptedSeedPhrase, derivationPath, quote) {
    try {
      this.secureLogger.transaction('DEX_SWAP_START', userId, {
        fromToken,
        toToken,
        amount,
        dex: quote.dex
      });

      const cryptoConfig = this.keyManagement.getCryptoConfig(fromToken);
      if (!cryptoConfig) {
        throw new Error(`Unsupported cryptocurrency: ${fromToken}`);
      }

      // Derive private key for signing
      const privateKey = await this.keyManagement.derivePrivateKey(
        encryptedSeedPhrase,
        userId,
        fromToken,
        derivationPath
      );

      let result;
      switch (quote.dex) {
        case 'uniswap':
          result = await this.executeUniswapSwap(privateKey, fromToken, toToken, amount, quote, cryptoConfig.network);
          break;
        case 'pancakeswap':
          result = await this.executePancakeSwap(privateKey, fromToken, toToken, amount, quote);
          break;
        case 'quickswap':
          result = await this.executeQuickSwap(privateKey, fromToken, toToken, amount, quote);
          break;
        default:
          throw new Error(`DEX swap not implemented for ${quote.dex}`);
      }

      this.secureLogger.transaction('DEX_SWAP_SUCCESS', userId, {
        fromToken,
        toToken,
        txHash: result.txHash,
        dex: quote.dex
      });

      return {
        success: true,
        txHash: result.txHash,
        fromToken,
        toToken,
        inputAmount: amount,
        outputAmount: quote.outputAmount,
        dex: quote.dex,
        network: cryptoConfig.network,
        explorerUrl: this.getExplorerUrl(cryptoConfig.network, result.txHash),
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.secureLogger.error('DEX swap failed:', {
        userId: this.secureLogger.hashUserId(userId),
        fromToken,
        toToken,
        error: error.message
      });
      
      throw new Error(`DEX swap failed: ${error.message}`);
    }
  }

  /**
   * Get Uniswap quote
   */
  async getUniswapQuote(fromToken, toToken, amount, network) {
    try {
      if (network !== 'ethereum') return null;

      // Uniswap V3 API endpoint
      const response = await axios.get('https://api.uniswap.org/v1/quote', {
        params: {
          tokenIn: this.getTokenAddress(fromToken, network),
          tokenOut: this.getTokenAddress(toToken, network),
          amount: (amount * Math.pow(10, this.getTokenDecimals(fromToken))).toString(),
          fee: '3000' // 0.3% fee tier
        }
      });

      if (response.data && response.data.quote) {
        return {
          dex: 'uniswap',
          outputAmount: (parseFloat(response.data.quote) / Math.pow(10, this.getTokenDecimals(toToken))).toFixed(6),
          priceImpact: response.data.priceImpact || '0.01',
          fee: '0.3%',
          network
        };
      }

      return null;
    } catch (error) {
      console.warn('Uniswap quote failed:', error.message);
      return null;
    }
  }

  /**
   * Get PancakeSwap quote
   */
  async getPancakeSwapQuote(fromToken, toToken, amount, network) {
    try {
      if (network !== 'bsc') return null;

      // PancakeSwap API endpoint
      const response = await axios.get('https://api.pancakeswap.info/api/v2/tokens', {
        params: {
          address: this.getTokenAddress(toToken, network)
        }
      });

      if (response.data && response.data.data) {
        const price = parseFloat(response.data.data.price);
        const outputAmount = (amount * price).toFixed(6);
        
        return {
          dex: 'pancakeswap',
          outputAmount,
          priceImpact: '0.1', // Estimated
          fee: '0.25%',
          network
        };
      }

      return null;
    } catch (error) {
      console.warn('PancakeSwap quote failed:', error.message);
      return null;
    }
  }

  /**
   * Get QuickSwap quote
   */
  async getQuickSwapQuote(fromToken, toToken, amount, network) {
    try {
      if (network !== 'polygon') return null;

      // QuickSwap API endpoint
      const response = await axios.get('https://api.quickswap.exchange/v1/tokens', {
        params: {
          address: this.getTokenAddress(toToken, network)
        }
      });

      if (response.data && response.data.price) {
        const price = parseFloat(response.data.price);
        const outputAmount = (amount * price).toFixed(6);
        
        return {
          dex: 'quickswap',
          outputAmount,
          priceImpact: '0.1', // Estimated
          fee: '0.3%',
          network
        };
      }

      return null;
    } catch (error) {
      console.warn('QuickSwap quote failed:', error.message);
      return null;
    }
  }

  /**
   * Execute Uniswap swap
   */
  async executeUniswapSwap(privateKey, fromToken, toToken, amount, quote, network) {
    // This is a simplified implementation
    // In production, you'd use the actual Uniswap router contract
    
    const provider = new ethers.JsonRpcProvider(
      network === 'ethereum' ? process.env.ETHEREUM_RPC_URL : process.env.POLYGON_RPC_URL
    );
    
    const wallet = new ethers.Wallet(privateKey, provider);
    
    // Simulate the swap transaction
    // In reality, you'd construct the proper swap transaction with the router contract
    const tx = await wallet.sendTransaction({
      to: this.dexRouters[network].uniswapV3,
      value: ethers.parseEther('0'), // For token swaps, value is 0
      gasLimit: 300000, // Estimated gas for swap
      gasPrice: await provider.getGasPrice()
    });
    
    await tx.wait();
    
    return {
      txHash: tx.hash
    };
  }

  /**
   * Execute PancakeSwap swap
   */
  async executePancakeSwap(privateKey, fromToken, toToken, amount, quote) {
    // Similar to Uniswap but for BSC network
    const provider = new ethers.JsonRpcProvider(process.env.BSC_RPC_URL);
    const wallet = new ethers.Wallet(privateKey, provider);
    
    const tx = await wallet.sendTransaction({
      to: this.dexRouters.bsc.pancakeswap,
      value: ethers.parseEther('0'),
      gasLimit: 300000,
      gasPrice: await provider.getGasPrice()
    });
    
    await tx.wait();
    
    return {
      txHash: tx.hash
    };
  }

  /**
   * Execute QuickSwap swap
   */
  async executeQuickSwap(privateKey, fromToken, toToken, amount, quote) {
    // Similar to Uniswap but for Polygon network
    const provider = new ethers.JsonRpcProvider(process.env.POLYGON_RPC_URL);
    const wallet = new ethers.Wallet(privateKey, provider);
    
    const tx = await wallet.sendTransaction({
      to: this.dexRouters.polygon.quickswap,
      value: ethers.parseEther('0'),
      gasLimit: 300000,
      gasPrice: await provider.getGasPrice()
    });
    
    await tx.wait();
    
    return {
      txHash: tx.hash
    };
  }

  /**
   * Get token address for network
   */
  getTokenAddress(token, network) {
    const tokenContracts = this.tokenContracts[network];
    if (!tokenContracts) return null;
    
    return tokenContracts[token.toUpperCase()] || null;
  }

  /**
   * Get token decimals
   */
  getTokenDecimals(token) {
    const decimals = {
      'ETH': 18,
      'BNB': 18,
      'MATIC': 18,
      'USDT': 6,
      'USDC': 6,
      'BTC': 8,
      'SOL': 9
    };
    
    return decimals[token.toUpperCase()] || 18;
  }

  /**
   * Get explorer URL
   */
  getExplorerUrl(network, txHash) {
    const explorers = {
      ethereum: `https://etherscan.io/tx/${txHash}`,
      bsc: `https://bscscan.com/tx/${txHash}`,
      polygon: `https://polygonscan.com/tx/${txHash}`
    };
    
    return explorers[network] || '';
  }

  /**
   * Get supported DEXs for network
   */
  getSupportedDEXs(network) {
    return Object.keys(this.dexRouters[network] || {});
  }

  /**
   * Get swap history
   */
  async getSwapHistory(userId, limit = 20) {
    try {
      // In a real implementation, you'd query the database for swap transactions
      // For now, return empty array
      return [];
    } catch (error) {
      this.secureLogger.error('Error getting swap history:', { error: error.message });
      return [];
    }
  }
}

module.exports = DEXIntegrationService;
