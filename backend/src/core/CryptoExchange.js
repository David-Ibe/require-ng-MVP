/**
 * CRYPTOCURRENCY EXCHANGE INTEGRATION CLASS
 * 
 * Handles all crypto trading operations for arbitrage execution
 * Manages hot/cold wallet security and automated trading strategies
 */

const axios = require('axios');
const crypto = require('crypto');
const logger = require('../utils/logger');

class CryptoExchange {
  constructor() {
    // Binance API Configuration
    this.binance = {
      apiKey: process.env.BINANCE_API_KEY,
      secretKey: process.env.BINANCE_SECRET_KEY,
      baseURL: 'https://api.binance.com',
      client: axios.create({
        baseURL: 'https://api.binance.com',
        headers: {
          'X-MBX-APIKEY': process.env.BINANCE_API_KEY
        }
      })
    };

    // Coinbase Pro API Configuration
    this.coinbase = {
      apiKey: process.env.COINBASE_API_KEY,
      secret: process.env.COINBASE_SECRET,
      passphrase: process.env.COINBASE_PASSPHRASE,
      baseURL: 'https://api.pro.coinbase.com',
      client: axios.create({
        baseURL: 'https://api.pro.coinbase.com'
      })
    };

    // Exchange selection logic
    this.primaryExchange = 'binance';
    this.fallbackExchange = 'coinbase';

    // Hot wallet security thresholds
    this.hotWalletThresholds = {
      'USDT': 50000,    // $50k max in hot wallet
      'BTC': 2,         // 2 BTC max in hot wallet
      'ETH': 30,        // 30 ETH max in hot wallet
      'USDC': 50000     // $50k max in hot wallet
    };

    // Cold storage addresses (would be actual addresses in production)
    this.coldStorageAddresses = {
      'USDT': process.env.COLD_STORAGE_USDT_ADDRESS,
      'BTC': process.env.COLD_STORAGE_BTC_ADDRESS,
      'ETH': process.env.COLD_STORAGE_ETH_ADDRESS
    };
  }

  /**
   * MARKET BUY EXECUTION (FIAT TO CRYPTO)
   * 
   * Executes market buy orders for cross-border payment arbitrage
   */
  async executeMarketBuy({ baseCurrency, quoteCurrency, quoteAmount, exchange = null }) {
    try {
      const selectedExchange = exchange || this.primaryExchange;
      
      logger.info('Executing market buy order', {
        baseCurrency,
        quoteCurrency,
        quoteAmount,
        exchange: selectedExchange
      });

      let result;

      if (selectedExchange === 'binance') {
        result = await this.executeBinanceMarketBuy(baseCurrency, quoteCurrency, quoteAmount);
      } else if (selectedExchange === 'coinbase') {
        result = await this.executeCoinbaseMarketBuy(baseCurrency, quoteCurrency, quoteAmount);
      }

      // Fallback to alternative exchange if primary fails
      if (!result.success && exchange === null) {
        logger.warn('Primary exchange failed, trying fallback', {
          primaryExchange: selectedExchange,
          error: result.error
        });

        const fallbackExchange = selectedExchange === 'binance' ? 'coinbase' : 'binance';
        
        if (fallbackExchange === 'binance') {
          result = await this.executeBinanceMarketBuy(baseCurrency, quoteCurrency, quoteAmount);
        } else {
          result = await this.executeCoinbaseMarketBuy(baseCurrency, quoteCurrency, quoteAmount);
        }
      }

      if (result.success) {
        logger.info('Market buy executed successfully', {
          baseCurrency,
          quoteCurrency,
          executedQuantity: result.executedQuantity,
          averagePrice: result.averagePrice,
          exchange: result.exchange
        });

        // Update hot wallet monitoring
        await this.updateWalletBalance(baseCurrency, result.executedQuantity, 'add');
      }

      return result;

    } catch (error) {
      logger.error('Market buy execution failed', {
        baseCurrency,
        quoteCurrency,
        quoteAmount,
        error: error.message
      });

      return {
        success: false,
        error: 'Market buy execution failed',
        details: error.message
      };
    }
  }

  /**
   * MARKET SELL EXECUTION (CRYPTO TO FIAT)
   * 
   * Executes market sell orders for crypto sale arbitrage
   */
  async executeMarketSell({ baseCurrency, quoteCurrency, baseAmount, exchange = null }) {
    try {
      const selectedExchange = exchange || this.primaryExchange;
      
      logger.info('Executing market sell order', {
        baseCurrency,
        quoteCurrency,
        baseAmount,
        exchange: selectedExchange
      });

      // Check if we have sufficient balance
      const balance = await this.getWalletBalance(baseCurrency, selectedExchange);
      if (!balance.success || balance.availableBalance < baseAmount) {
        throw new Error(`Insufficient ${baseCurrency} balance for sell order`);
      }

      let result;

      if (selectedExchange === 'binance') {
        result = await this.executeBinanceMarketSell(baseCurrency, quoteCurrency, baseAmount);
      } else if (selectedExchange === 'coinbase') {
        result = await this.executeCoinbaseMarketSell(baseCurrency, quoteCurrency, baseAmount);
      }

      // Fallback to alternative exchange if primary fails
      if (!result.success && exchange === null) {
        logger.warn('Primary exchange failed, trying fallback', {
          primaryExchange: selectedExchange,
          error: result.error
        });

        const fallbackExchange = selectedExchange === 'binance' ? 'coinbase' : 'binance';
        
        if (fallbackExchange === 'binance') {
          result = await this.executeBinanceMarketSell(baseCurrency, quoteCurrency, baseAmount);
        } else {
          result = await this.executeCoinbaseMarketSell(baseCurrency, quoteCurrency, baseAmount);
        }
      }

      if (result.success) {
        logger.info('Market sell executed successfully', {
          baseCurrency,
          quoteCurrency,
          executedValue: result.executedValue,
          averagePrice: result.averagePrice,
          exchange: result.exchange
        });

        // Update hot wallet monitoring
        await this.updateWalletBalance(baseCurrency, baseAmount, 'subtract');
      }

      return result;

    } catch (error) {
      logger.error('Market sell execution failed', {
        baseCurrency,
        quoteCurrency,
        baseAmount,
        error: error.message
      });

      return {
        success: false,
        error: 'Market sell execution failed',
        details: error.message
      };
    }
  }

  /**
   * BINANCE TRADING IMPLEMENTATION
   */
  async executeBinanceMarketBuy(baseCurrency, quoteCurrency, quoteAmount) {
    try {
      const symbol = `${baseCurrency}${quoteCurrency}`;
      
      const params = {
        symbol,
        side: 'BUY',
        type: 'MARKET',
        quoteOrderQty: quoteAmount,
        timestamp: Date.now()
      };

      // Create signature
      const queryString = new URLSearchParams(params).toString();
      const signature = crypto
        .createHmac('sha256', this.binance.secretKey)
        .update(queryString)
        .digest('hex');

      params.signature = signature;

      const response = await this.binance.client.post('/api/v3/order', null, { params });

      if (response.data.status === 'FILLED') {
        return {
          success: true,
          exchange: 'binance',
          orderId: response.data.orderId,
          executedQuantity: parseFloat(response.data.executedQty),
          averagePrice: this.calculateAveragePrice(response.data.fills),
          fills: response.data.fills
        };
      } else {
        return {
          success: false,
          error: `Order not filled. Status: ${response.data.status}`
        };
      }

    } catch (error) {
      logger.error('Binance market buy error', {
        error: error.response?.data || error.message
      });

      return {
        success: false,
        error: error.response?.data?.msg || 'Binance API error'
      };
    }
  }

  async executeBinanceMarketSell(baseCurrency, quoteCurrency, baseAmount) {
    try {
      const symbol = `${baseCurrency}${quoteCurrency}`;
      
      const params = {
        symbol,
        side: 'SELL',
        type: 'MARKET',
        quantity: baseAmount,
        timestamp: Date.now()
      };

      // Create signature
      const queryString = new URLSearchParams(params).toString();
      const signature = crypto
        .createHmac('sha256', this.binance.secretKey)
        .update(queryString)
        .digest('hex');

      params.signature = signature;

      const response = await this.binance.client.post('/api/v3/order', null, { params });

      if (response.data.status === 'FILLED') {
        const averagePrice = this.calculateAveragePrice(response.data.fills);
        const executedValue = parseFloat(response.data.executedQty) * averagePrice;

        return {
          success: true,
          exchange: 'binance',
          orderId: response.data.orderId,
          executedQuantity: parseFloat(response.data.executedQty),
          executedValue,
          averagePrice,
          fills: response.data.fills
        };
      } else {
        return {
          success: false,
          error: `Order not filled. Status: ${response.data.status}`
        };
      }

    } catch (error) {
      logger.error('Binance market sell error', {
        error: error.response?.data || error.message
      });

      return {
        success: false,
        error: error.response?.data?.msg || 'Binance API error'
      };
    }
  }

  /**
   * COINBASE PRO TRADING IMPLEMENTATION
   */
  async executeCoinbaseMarketBuy(baseCurrency, quoteCurrency, quoteAmount) {
    try {
      const productId = `${baseCurrency}-${quoteCurrency}`;
      
      const orderData = {
        type: 'market',
        side: 'buy',
        product_id: productId,
        funds: quoteAmount.toString()
      };

      const response = await this.makeCoinbaseRequest('POST', '/orders', orderData);

      if (response.status === 'pending' || response.status === 'done') {
        // Get fill details
        const fills = await this.getCoinbaseFills(response.id);
        
        return {
          success: true,
          exchange: 'coinbase',
          orderId: response.id,
          executedQuantity: parseFloat(response.filled_size || response.size),
          averagePrice: parseFloat(response.executed_value) / parseFloat(response.filled_size),
          fills: fills
        };
      } else {
        return {
          success: false,
          error: `Order failed. Status: ${response.status}`
        };
      }

    } catch (error) {
      logger.error('Coinbase market buy error', {
        error: error.message
      });

      return {
        success: false,
        error: 'Coinbase API error'
      };
    }
  }

  async executeCoinbaseMarketSell(baseCurrency, quoteCurrency, baseAmount) {
    try {
      const productId = `${baseCurrency}-${quoteCurrency}`;
      
      const orderData = {
        type: 'market',
        side: 'sell',
        product_id: productId,
        size: baseAmount.toString()
      };

      const response = await this.makeCoinbaseRequest('POST', '/orders', orderData);

      if (response.status === 'pending' || response.status === 'done') {
        const executedValue = parseFloat(response.executed_value || 0);
        const executedQuantity = parseFloat(response.filled_size || response.size);
        
        return {
          success: true,
          exchange: 'coinbase',
          orderId: response.id,
          executedQuantity,
          executedValue,
          averagePrice: executedValue / executedQuantity
        };
      } else {
        return {
          success: false,
          error: `Order failed. Status: ${response.status}`
        };
      }

    } catch (error) {
      logger.error('Coinbase market sell error', {
        error: error.message
      });

      return {
        success: false,
        error: 'Coinbase API error'
      };
    }
  }

  /**
   * WALLET MANAGEMENT AND SECURITY
   */
  async getWalletBalances(exchange = 'binance') {
    try {
      if (exchange === 'binance') {
        return await this.getBinanceBalances();
      } else if (exchange === 'coinbase') {
        return await this.getCoinbaseBalances();
      }

      return {
        success: false,
        error: 'Unsupported exchange'
      };

    } catch (error) {
      logger.error('Wallet balance fetch error', {
        exchange,
        error: error.message
      });

      return {
        success: false,
        error: 'Balance fetch failed'
      };
    }
  }

  async getBinanceBalances() {
    try {
      const params = {
        timestamp: Date.now()
      };

      const queryString = new URLSearchParams(params).toString();
      const signature = crypto
        .createHmac('sha256', this.binance.secretKey)
        .update(queryString)
        .digest('hex');

      params.signature = signature;

      const response = await this.binance.client.get('/api/v3/account', { params });

      const balances = {};
      response.data.balances
        .filter(balance => parseFloat(balance.free) > 0 || parseFloat(balance.locked) > 0)
        .forEach(balance => {
          balances[balance.asset] = {
            available: parseFloat(balance.free),
            locked: parseFloat(balance.locked),
            total: parseFloat(balance.free) + parseFloat(balance.locked)
          };
        });

      return {
        success: true,
        balances
      };

    } catch (error) {
      logger.error('Binance balance fetch error', {
        error: error.response?.data || error.message
      });

      return {
        success: false,
        error: 'Binance balance fetch failed'
      };
    }
  }

  async getCoinbaseBalances() {
    try {
      const response = await this.makeCoinbaseRequest('GET', '/accounts');

      const balances = {};
      response
        .filter(account => parseFloat(account.balance) > 0)
        .forEach(account => {
          balances[account.currency] = {
            available: parseFloat(account.available),
            locked: parseFloat(account.hold),
            total: parseFloat(account.balance)
          };
        });

      return {
        success: true,
        balances
      };

    } catch (error) {
      logger.error('Coinbase balance fetch error', {
        error: error.message
      });

      return {
        success: false,
        error: 'Coinbase balance fetch failed'
      };
    }
  }

  /**
   * HOT WALLET SECURITY MANAGEMENT
   */
  async monitorHotWalletSecurity() {
    try {
      logger.info('Monitoring hot wallet security');

      const balances = await this.getWalletBalances();
      
      if (!balances.success) {
        throw new Error('Failed to fetch wallet balances');
      }

      for (const [currency, balance] of Object.entries(balances.balances)) {
        const threshold = this.hotWalletThresholds[currency];
        
        if (threshold && balance.total > threshold) {
          const excessAmount = balance.total - (threshold * 0.5); // Keep 50% of threshold
          await this.transferToColdStorage(currency, excessAmount);
        }
      }

      // Check for low balances that might affect operations
      await this.ensureOperationalLiquidity(balances.balances);

    } catch (error) {
      logger.error('Hot wallet security monitoring failed', {
        error: error.message
      });
    }
  }

  async transferToColdStorage(currency, amount) {
    try {
      logger.info('Transferring excess funds to cold storage', {
        currency,
        amount
      });

      const coldStorageAddress = this.coldStorageAddresses[currency];
      
      if (!coldStorageAddress) {
        logger.warn('No cold storage address configured', { currency });
        return;
      }

      // In a real implementation, this would execute a withdrawal to cold storage
      // For now, we'll log the action
      logger.info('Cold storage transfer simulated', {
        currency,
        amount,
        destination: coldStorageAddress.substring(0, 8) + '...'
      });

      return {
        success: true,
        txId: 'simulated_cold_storage_transfer'
      };

    } catch (error) {
      logger.error('Cold storage transfer failed', {
        currency,
        amount,
        error: error.message
      });

      return {
        success: false,
        error: error.message
      };
    }
  }

  async ensureOperationalLiquidity(balances) {
    const minimumBalances = {
      'USDT': 10000,  // $10k minimum for operations
      'BTC': 0.5,     // 0.5 BTC minimum
      'ETH': 5        // 5 ETH minimum
    };

    for (const [currency, minBalance] of Object.entries(minimumBalances)) {
      const currentBalance = balances[currency]?.available || 0;
      
      if (currentBalance < minBalance) {
        logger.warn('Low operational balance detected', {
          currency,
          currentBalance,
          minimumRequired: minBalance
        });

        // In production, this would trigger alerts or automatic rebalancing
        await this.alertLowBalance(currency, currentBalance, minBalance);
      }
    }
  }

  /**
   * PRICE MONITORING AND ARBITRAGE DETECTION
   */
  async getCurrentPrices(symbols = []) {
    try {
      const defaultSymbols = ['USDTNGN', 'BTCUSDT', 'ETHUSDT', 'USDCUSDT'];
      const targetSymbols = symbols.length > 0 ? symbols : defaultSymbols;

      const params = symbols.length > 0 
        ? { symbols: JSON.stringify(targetSymbols) }
        : {};

      const response = await this.binance.client.get('/api/v3/ticker/price', { params });

      const prices = {};
      (Array.isArray(response.data) ? response.data : [response.data])
        .forEach(ticker => {
          prices[ticker.symbol] = parseFloat(ticker.price);
        });

      return {
        success: true,
        prices,
        timestamp: Date.now()
      };

    } catch (error) {
      logger.error('Price fetch error', {
        error: error.response?.data || error.message
      });

      return {
        success: false,
        error: 'Price fetch failed'
      };
    }
  }

  async getArbitrageOpportunities() {
    try {
      // Get prices from multiple exchanges
      const binancePrices = await this.getCurrentPrices();
      // Could add more exchanges here for comparison

      if (!binancePrices.success) {
        throw new Error('Failed to fetch prices');
      }

      // Analyze arbitrage opportunities
      const opportunities = this.analyzeArbitrageOpportunities(binancePrices.prices);

      return {
        success: true,
        opportunities,
        timestamp: Date.now()
      };

    } catch (error) {
      logger.error('Arbitrage analysis error', {
        error: error.message
      });

      return {
        success: false,
        error: 'Arbitrage analysis failed'
      };
    }
  }

  /**
   * UTILITY FUNCTIONS
   */
  calculateAveragePrice(fills) {
    if (!fills || fills.length === 0) return 0;

    const totalValue = fills.reduce((sum, fill) => {
      return sum + (parseFloat(fill.price) * parseFloat(fill.qty));
    }, 0);

    const totalQuantity = fills.reduce((sum, fill) => {
      return sum + parseFloat(fill.qty);
    }, 0);

    return totalValue / totalQuantity;
  }

  async makeCoinbaseRequest(method, path, body = null) {
    const timestamp = Date.now() / 1000;
    const message = timestamp + method + path + (body ? JSON.stringify(body) : '');
    
    const signature = crypto
      .createHmac('sha256', Buffer.from(this.coinbase.secret, 'base64'))
      .update(message)
      .digest('base64');

    const headers = {
      'CB-ACCESS-KEY': this.coinbase.apiKey,
      'CB-ACCESS-SIGN': signature,
      'CB-ACCESS-TIMESTAMP': timestamp,
      'CB-ACCESS-PASSPHRASE': this.coinbase.passphrase,
      'Content-Type': 'application/json'
    };

    const config = {
      method,
      url: path,
      headers,
      data: body
    };

    const response = await this.coinbase.client.request(config);
    return response.data;
  }

  async getCoinbaseFills(orderId) {
    try {
      return await this.makeCoinbaseRequest('GET', `/fills?order_id=${orderId}`);
    } catch (error) {
      logger.error('Coinbase fills fetch error', { orderId, error: error.message });
      return [];
    }
  }

  analyzeArbitrageOpportunities(prices) {
    // Simplified arbitrage analysis
    // In production, this would be much more sophisticated
    const opportunities = [];

    // Example: USDT price differences that could indicate arbitrage opportunities
    const usdtNgnPrice = prices['USDTNGN'];
    const expectedRate = 1650; // Example expected NGN/USDT rate

    if (usdtNgnPrice && Math.abs(usdtNgnPrice - expectedRate) > 10) {
      opportunities.push({
        pair: 'USDT/NGN',
        currentPrice: usdtNgnPrice,
        expectedPrice: expectedRate,
        spread: Math.abs(usdtNgnPrice - expectedRate),
        opportunity: usdtNgnPrice > expectedRate ? 'sell' : 'buy',
        profitPotential: Math.abs(usdtNgnPrice - expectedRate) / expectedRate
      });
    }

    return opportunities;
  }

  async updateWalletBalance(currency, amount, operation) {
    // This would update internal balance tracking
    logger.info('Wallet balance updated', {
      currency,
      amount,
      operation
    });
  }

  async getWalletBalance(currency, exchange) {
    const balances = await this.getWalletBalances(exchange);
    
    if (balances.success && balances.balances[currency]) {
      return {
        success: true,
        availableBalance: balances.balances[currency].available,
        totalBalance: balances.balances[currency].total
      };
    }

    return {
      success: false,
      error: 'Balance not found'
    };
  }

  async alertLowBalance(currency, currentBalance, minimumRequired) {
    logger.warn('LOW BALANCE ALERT', {
      currency,
      currentBalance,
      minimumRequired,
      shortfall: minimumRequired - currentBalance
    });

    // In production, this would send alerts to administrators
    // Could integrate with Slack, email, SMS, etc.
  }
}

module.exports = CryptoExchange;
