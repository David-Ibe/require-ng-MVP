const { ethers } = require('ethers');
const { db: knex } = require('../config/database');
const logger = require('../utils/logger');
const WalletService = require('./walletService');

class SwapService {
  constructor() {
    this.walletService = new WalletService();
    
    // Initialize providers
    try {
      this.ethereumProvider = new ethers.JsonRpcProvider(
'https://eth.llamarpc.com'
      );
    } catch (error) {
      logger.warn('Failed to initialize Ethereum provider for swaps');
      this.ethereumProvider = null;
    }

    try {
      this.bscProvider = new ethers.JsonRpcProvider(
'https://bsc-dataseed1.binance.org/'
      );
    } catch (error) {
      logger.warn('Failed to initialize BSC provider for swaps');
      this.bscProvider = null;
    }

    // Swap configuration
    this.swapConfig = {
      // Supported swap pairs
      pairs: [
        // BTC pairs
        { from: 'BTC', to: 'ETH', rate: 0.033, fee: 0.0025 },
        { from: 'BTC', to: 'USDC-ETH', rate: 85000, fee: 0.0025 },
        { from: 'BTC', to: 'USDC-BSC', rate: 85000, fee: 0.0025 },
        { from: 'BTC', to: 'USDC-TRON', rate: 85000, fee: 0.0025 },
        { from: 'BTC', to: 'USDT-ETH', rate: 85000, fee: 0.0025 },
        { from: 'BTC', to: 'USDT-BSC', rate: 85000, fee: 0.0025 },
        { from: 'BTC', to: 'USDT-TRON', rate: 85000, fee: 0.0025 },
        { from: 'BTC', to: 'NGN', rate: 136000000, fee: 0.0025 },
        
        // ETH pairs
        { from: 'ETH', to: 'BTC', rate: 30.3, fee: 0.0025 },
        { from: 'ETH', to: 'USDC-ETH', rate: 2800, fee: 0.0025 },
        { from: 'ETH', to: 'USDC-BSC', rate: 2800, fee: 0.0025 },
        { from: 'ETH', to: 'USDC-TRON', rate: 2800, fee: 0.0025 },
        { from: 'ETH', to: 'USDT-ETH', rate: 2800, fee: 0.0025 },
        { from: 'ETH', to: 'USDT-BSC', rate: 2800, fee: 0.0025 },
        { from: 'ETH', to: 'USDT-TRON', rate: 2800, fee: 0.0025 },
        { from: 'ETH', to: 'NGN', rate: 4480000, fee: 0.0025 },
        
        // TRX pairs
        { from: 'TRX', to: 'ETH', rate: 0.000029, fee: 0.0025 },
        { from: 'TRX', to: 'USDC-ETH', rate: 0.08, fee: 0.0025 },
        { from: 'TRX', to: 'USDC-BSC', rate: 0.08, fee: 0.0025 },
        { from: 'TRX', to: 'USDC-TRON', rate: 0.08, fee: 0.0025 },
        { from: 'TRX', to: 'USDT-ETH', rate: 0.08, fee: 0.0025 },
        { from: 'TRX', to: 'USDT-BSC', rate: 0.08, fee: 0.0025 },
        { from: 'TRX', to: 'USDT-TRON', rate: 0.08, fee: 0.0025 },
        { from: 'TRX', to: 'NGN', rate: 128, fee: 0.0025 },
        
        // BNB pairs
        { from: 'BNB', to: 'ETH', rate: 0.93, fee: 0.0025 },
        { from: 'BNB', to: 'USDC-ETH', rate: 300, fee: 0.0025 },
        { from: 'BNB', to: 'USDC-BSC', rate: 300, fee: 0.0025 },
        { from: 'BNB', to: 'USDC-TRON', rate: 300, fee: 0.0025 },
        { from: 'BNB', to: 'USDT-ETH', rate: 300, fee: 0.0025 },
        { from: 'BNB', to: 'USDT-BSC', rate: 300, fee: 0.0025 },
        { from: 'BNB', to: 'USDT-TRON', rate: 300, fee: 0.0025 },
        { from: 'BNB', to: 'NGN', rate: 480000, fee: 0.0025 },
        
        // USDC pairs (reverse)
        { from: 'USDC-ETH', to: 'BTC', rate: 0.000012, fee: 0.0025 },
        { from: 'USDC-ETH', to: 'ETH', rate: 0.000357, fee: 0.0025 },
        { from: 'USDC-ETH', to: 'TRX', rate: 12.5, fee: 0.0025 },
        { from: 'USDC-ETH', to: 'BNB', rate: 0.00333, fee: 0.0025 },
        { from: 'USDC-BSC', to: 'BTC', rate: 0.000012, fee: 0.0025 },
        { from: 'USDC-BSC', to: 'ETH', rate: 0.000357, fee: 0.0025 },
        { from: 'USDC-BSC', to: 'TRX', rate: 12.5, fee: 0.0025 },
        { from: 'USDC-BSC', to: 'BNB', rate: 0.00333, fee: 0.0025 },
        { from: 'USDC-TRON', to: 'BTC', rate: 0.000012, fee: 0.0025 },
        { from: 'USDC-TRON', to: 'ETH', rate: 0.000357, fee: 0.0025 },
        { from: 'USDC-TRON', to: 'TRX', rate: 12.5, fee: 0.0025 },
        { from: 'USDC-TRON', to: 'BNB', rate: 0.00333, fee: 0.0025 },
        
        // USDT pairs (reverse)
        { from: 'USDT-ETH', to: 'BTC', rate: 0.000012, fee: 0.0025 },
        { from: 'USDT-ETH', to: 'ETH', rate: 0.000357, fee: 0.0025 },
        { from: 'USDT-ETH', to: 'TRX', rate: 12.5, fee: 0.0025 },
        { from: 'USDT-ETH', to: 'BNB', rate: 0.00333, fee: 0.0025 },
        { from: 'USDT-BSC', to: 'BTC', rate: 0.000012, fee: 0.0025 },
        { from: 'USDT-BSC', to: 'ETH', rate: 0.000357, fee: 0.0025 },
        { from: 'USDT-BSC', to: 'TRX', rate: 12.5, fee: 0.0025 },
        { from: 'USDT-BSC', to: 'BNB', rate: 0.00333, fee: 0.0025 },
        { from: 'USDT-TRON', to: 'BTC', rate: 0.000012, fee: 0.0025 },
        { from: 'USDT-TRON', to: 'ETH', rate: 0.000357, fee: 0.0025 },
        { from: 'USDT-TRON', to: 'TRX', rate: 12.5, fee: 0.0025 },
        { from: 'USDT-TRON', to: 'BNB', rate: 0.00333, fee: 0.0025 },
        
        // NGN pairs (reverse)
        { from: 'NGN', to: 'BTC', rate: 0.000000007, fee: 0.0025 },
        { from: 'NGN', to: 'ETH', rate: 0.00000022, fee: 0.0025 },
        { from: 'NGN', to: 'TRX', rate: 0.0078, fee: 0.0025 },
        { from: 'NGN', to: 'BNB', rate: 0.0000021, fee: 0.0025 }
      ],
      
      // Minimum swap amounts (reduced for better user experience)
      minAmounts: {
        'BTC': 0.0001,
        'ETH': 0.001,
        'TRX': 1,
        'BNB': 0.0001,
        'USDC-ETH': 0.1,
        'USDC-BSC': 0.1,
        'USDC-TRON': 0.1,
        'USDC-BTC': 0.1,
        'USDT-ETH': 0.1,
        'USDT-BSC': 0.1,
        'USDT-TRON': 0.1,
        'NGN': 10
      },
      
      // Maximum swap amounts
      maxAmounts: {
        'BTC': 10,
        'ETH': 100,
        'TRX': 1000000,
        'BNB': 1000,
        'USDC-ETH': 100000,
        'USDC-BSC': 100000,
        'USDC-TRON': 100000,
        'USDC-BTC': 100000,
        'USDT-ETH': 100000,
        'USDT-BSC': 100000,
        'USDT-TRON': 100000,
        'NGN': 100000000
      }
    };
  }

  /**
   * Map simple currency symbols to network-specific variants
   */
  mapCurrencyToNetworkVariant(currency, fromCurrency) {
    // If it's already a network-specific variant, return as is
    if (currency.includes('-')) {
      return currency;
    }

    // Map simple symbols to network variants based on the from currency
    const networkMap = {
      'BTC': 'BTC',
      'ETH': 'ETH', 
      'TRX': 'TRX',
      'BNB': 'BNB',
      'USDT': fromCurrency === 'BNB' ? 'USDT-BSC' : 'USDT-ETH', // Default to BSC for BNB, ETH for others
      'USDC': fromCurrency === 'BNB' ? 'USDC-BSC' : 'USDC-ETH', // Default to BSC for BNB, ETH for others
      'NGN': 'NGN'
    };

    return networkMap[currency] || currency;
  }

  /**
   * Get swap rate for a currency pair
   */
  async getSwapRate(fromCurrency, toCurrency) {
    try {
      // Map currencies to network-specific variants
      const mappedFromCurrency = this.mapCurrencyToNetworkVariant(fromCurrency, fromCurrency);
      const mappedToCurrency = this.mapCurrencyToNetworkVariant(toCurrency, fromCurrency);

      // Find the swap pair
      const pair = this.swapConfig.pairs.find(
        p => p.from === mappedFromCurrency && p.to === mappedToCurrency
      );

      if (!pair) {
        throw new Error(`Swap pair not supported: ${fromCurrency} to ${toCurrency}`);
      }

      // Get live rates from exchange rate service
      const ExchangeRateService = require('./exchange-rates');
      const cryptoIdMapping = ExchangeRateService.getCryptoIdMapping();
      
      let liveRate = pair.rate; // Default to configured rate
      
      try {
        // Try to get live rate using mapped currencies
        const fromRate = await ExchangeRateService.getUSDPrice(cryptoIdMapping[mappedFromCurrency]);
        const toRate = await ExchangeRateService.getUSDPrice(cryptoIdMapping[mappedToCurrency]);
        
        if (fromRate && toRate && fromRate > 0) {
          liveRate = toRate / fromRate;
        }
      } catch (error) {
        logger.warn(`Failed to get live rate for ${mappedFromCurrency}/${mappedToCurrency}, using default:`, error.message);
      }

      return {
        fromCurrency: mappedFromCurrency,
        toCurrency: mappedToCurrency,
        originalFromCurrency: fromCurrency,
        originalToCurrency: toCurrency,
        rate: liveRate,
        fee: pair.fee,
        minAmount: this.swapConfig.minAmounts[mappedFromCurrency] || 0,
        maxAmount: this.swapConfig.maxAmounts[mappedFromCurrency] || 0
      };

    } catch (error) {
      logger.error(`Error getting swap rate for ${fromCurrency} to ${toCurrency}:`, error);
      throw error;
    }
  }

  /**
   * Calculate swap details
   */
  async calculateSwap(fromCurrency, toCurrency, amount) {
    try {
      const swapRate = await this.getSwapRate(fromCurrency, toCurrency);
      
      const numAmount = parseFloat(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        throw new Error('Invalid amount');
      }

      // Check minimum and maximum amounts
      if (numAmount < swapRate.minAmount) {
        throw new Error(`Minimum swap amount is ${swapRate.minAmount} ${fromCurrency}`);
      }

      if (numAmount > swapRate.maxAmount) {
        throw new Error(`Maximum swap amount is ${swapRate.maxAmount} ${fromCurrency}`);
      }

      // Calculate swap details
      const fee = numAmount * swapRate.fee;
      const netAmount = numAmount - fee;
      const receiveAmount = netAmount * swapRate.rate;

      return {
        fromCurrency,
        toCurrency,
        sendAmount: numAmount,
        receiveAmount: receiveAmount,
        rate: swapRate.rate,
        fee: fee,
        feePercentage: swapRate.fee * 100,
        estimatedTime: '2-5 minutes',
        minAmount: swapRate.minAmount,
        maxAmount: swapRate.maxAmount
      };

    } catch (error) {
      logger.error(`Error calculating swap for ${fromCurrency} to ${toCurrency}:`, error);
      throw error;
    }
  }

  /**
   * Execute a swap transaction
   */
  async executeSwap(userId, fromCurrency, toCurrency, amount) {
    try {
      logger.info(`Executing swap for user ${userId}: ${amount} ${fromCurrency} to ${toCurrency}`);
      console.log(`🔄 Swap request: ${fromCurrency} → ${toCurrency}, amount: ${amount}, user: ${userId}`);

      // Map currencies to network-specific variants
      const mappedFromCurrency = this.mapCurrencyToNetworkVariant(fromCurrency, fromCurrency);
      const mappedToCurrency = this.mapCurrencyToNetworkVariant(toCurrency, fromCurrency);

      // Validate swap
      const swapDetails = await this.calculateSwap(fromCurrency, toCurrency, amount);
      
      // Check user's balance using original currency (for wallet lookup)
      const userWallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: fromCurrency })
        .first();

      if (!userWallet) {
        console.log(`❌ Wallet not found for ${fromCurrency}, user: ${userId}`);
        throw new Error(`Wallet not found for ${fromCurrency}`);
      }

      console.log(`🔍 Found ${fromCurrency} wallet for user ${userId}:`, {
        balance: userWallet.balance,
        available_balance: userWallet.available_balance,
        address: userWallet.address
      });

      // Use available_balance for ledger operations (fallback to balance if available_balance is null)
      const availableBalance = parseFloat(userWallet.available_balance ?? userWallet.balance ?? 0);
      const requiredAmount = parseFloat(amount);

      console.log(`💰 Balance check: Available: ${availableBalance} ${fromCurrency}, Required: ${requiredAmount} ${fromCurrency}`);

      if (availableBalance < requiredAmount) {
        console.log(`❌ Insufficient balance: Available: ${availableBalance}, Required: ${requiredAmount}`);
        throw new Error(`Insufficient balance. Required: ${requiredAmount} ${fromCurrency}, Available: ${availableBalance} ${fromCurrency}`);
      }

      // Get destination wallet using mapped currency, fallback to original currency
      let destWallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: mappedToCurrency })
        .first();

      // If mapped currency wallet not found, try original currency
      if (!destWallet) {
        destWallet = await knex('wallets')
          .where({ user_id: userId, crypto_type: toCurrency })
          .first();
      }

      if (!destWallet) {
        throw new Error(`Destination wallet not found for ${toCurrency}. Please create a ${toCurrency} wallet first.`);
      }

      // Execute the swap (in production, this would be a real blockchain transaction)
      const transactionId = await this.performBlockchainSwap(
        userId,
        fromCurrency,
        toCurrency,
        swapDetails
      );

      // Update balances (use available_balance for ledger operations)
      const newFromBalance = availableBalance - requiredAmount;
      const destAvailableBalance = parseFloat(destWallet.available_balance ?? destWallet.balance ?? 0);
      const newToBalance = destAvailableBalance + swapDetails.receiveAmount;

      await this.walletService.updateWalletBalance(userId, fromCurrency, newFromBalance, 'available_balance');
      // Use the actual destination wallet currency (could be mapped or original)
      await this.walletService.updateWalletBalance(userId, destWallet.crypto_type, newToBalance, 'available_balance');

      // Create transaction record
      const [transaction] = await knex('crypto_transactions').insert({
        user_id: userId,
        wallet_id: userWallet.id,
        type: 'swap',
        amount: requiredAmount.toString(),
        currency: fromCurrency,
        recipient_address: destWallet.address,
        destination_currency: destWallet.crypto_type, // Use actual wallet currency
        destination_amount: swapDetails.receiveAmount.toString(),
        swap_rate: swapDetails.rate.toString(),
        swap_fee: swapDetails.fee.toString(),
        status: 'completed',
        transaction_hash: transactionId,
        created_at: new Date(),
        updated_at: new Date()
      }).returning('*');

      logger.info(`Swap completed successfully for user ${userId}: ${transaction.id}`);

      return {
        success: true,
        transactionId: transaction.id,
        swapDetails: swapDetails,
        newBalances: {
          [fromCurrency]: newFromBalance,
          [destWallet.crypto_type]: newToBalance
        }
      };

    } catch (error) {
      logger.error(`Error executing swap for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Perform blockchain swap (simulated for development)
   */
  async performBlockchainSwap(userId, fromCurrency, toCurrency, swapDetails) {
    try {
      // In production, this would:
      // 1. Connect to a DEX (like Uniswap, PancakeSwap, etc.)
      // 2. Execute the actual swap transaction
      // 3. Wait for confirmation
      // 4. Return the transaction hash

      // For development, simulate the swap
      const transactionHash = '0x' + require('crypto').randomBytes(32).toString('hex');
      
      logger.info(`Simulated blockchain swap: ${transactionHash}`);
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return transactionHash;

    } catch (error) {
      logger.error('Error performing blockchain swap:', error);
      throw new Error('Failed to execute blockchain swap');
    }
  }

  /**
   * Get swap history for a user
   */
  async getSwapHistory(userId, limit = 20) {
    try {
      const swaps = await knex('crypto_transactions')
        .where({ user_id: userId, type: 'swap' })
        .orderBy('created_at', 'desc')
        .limit(limit);

      return swaps.map(swap => ({
        id: swap.id,
        fromCurrency: swap.currency,
        toCurrency: swap.destination_currency,
        fromAmount: swap.amount,
        toAmount: swap.destination_amount,
        rate: swap.swap_rate,
        fee: swap.swap_fee,
        status: swap.status,
        transactionHash: swap.transaction_hash,
        createdAt: swap.created_at
      }));

    } catch (error) {
      logger.error(`Error getting swap history for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Get supported swap pairs
   */
  getSupportedPairs() {
    return this.swapConfig.pairs.map(pair => ({
      from: pair.from,
      to: pair.to,
      fromDisplay: this.walletService.getCryptoConfig(pair.from)?.displayName || pair.from,
      toDisplay: this.walletService.getCryptoConfig(pair.to)?.displayName || pair.to,
      fromIcon: this.walletService.getCryptoConfig(pair.from)?.icon || '₿',
      toIcon: this.walletService.getCryptoConfig(pair.to)?.icon || '₿'
    }));
  }

  /**
   * Validate swap request
   */
  validateSwapRequest(fromCurrency, toCurrency, amount) {
    try {
      // Map currencies to network-specific variants
      const mappedFromCurrency = this.mapCurrencyToNetworkVariant(fromCurrency, fromCurrency);
      const mappedToCurrency = this.mapCurrencyToNetworkVariant(toCurrency, fromCurrency);

      // Check if currencies are supported
      const fromConfig = this.walletService.getCryptoConfig(fromCurrency);
      const toConfig = this.walletService.getCryptoConfig(mappedToCurrency);

      if (!fromConfig || !toConfig) {
        return { valid: false, error: 'Unsupported currency' };
      }

      // Check if swap pair is supported
      const pair = this.swapConfig.pairs.find(
        p => p.from === mappedFromCurrency && p.to === mappedToCurrency
      );

      if (!pair) {
        return { valid: false, error: 'Swap pair not supported' };
      }

      // Check amount
      const numAmount = parseFloat(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        return { valid: false, error: 'Invalid amount' };
      }

      if (numAmount < this.swapConfig.minAmounts[mappedFromCurrency]) {
        return { 
          valid: false, 
          error: `Minimum amount is ${this.swapConfig.minAmounts[mappedFromCurrency]} ${fromCurrency}` 
        };
      }

      if (numAmount > this.swapConfig.maxAmounts[mappedFromCurrency]) {
        return { 
          valid: false, 
          error: `Maximum amount is ${this.swapConfig.maxAmounts[mappedFromCurrency]} ${fromCurrency}` 
        };
      }

      return { valid: true };

    } catch (error) {
      logger.error('Error validating swap request:', error);
      return { valid: false, error: 'Validation failed' };
    }
  }
}

module.exports = SwapService;
