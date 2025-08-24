const axios = require('axios');
const crypto = require('crypto');
const logger = require('../utils/logger');

class BinanceService {
  constructor() {
    this.apiKey = process.env.BINANCE_API_KEY;
    this.secretKey = process.env.BINANCE_SECRET_KEY;
    this.baseURL = 'https://api.binance.com';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'X-MBX-APIKEY': this.apiKey
      }
    });
  }

  // Create signature for authenticated requests
  createSignature(queryString) {
    return crypto
      .createHmac('sha256', this.secretKey)
      .update(queryString)
      .digest('hex');
  }

  // Add timestamp and signature to parameters
  signRequest(params = {}) {
    const timestamp = Date.now();
    const queryString = new URLSearchParams({
      ...params,
      timestamp
    }).toString();
    
    const signature = this.createSignature(queryString);
    
    return {
      ...params,
      timestamp,
      signature
    };
  }

  // Get account information
  async getAccountInfo() {
    try {
      const params = this.signRequest();
      const response = await this.client.get('/api/v3/account', { params });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance account info error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.msg || 'Failed to get account information'
      };
    }
  }

  // Get current prices
  async getCurrentPrices(symbols = []) {
    try {
      let url = '/api/v3/ticker/price';
      const params = {};
      
      if (symbols.length > 0) {
        params.symbols = JSON.stringify(symbols);
      }

      const response = await this.client.get(url, { params });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance prices error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch current prices'
      };
    }
  }

  // Get 24hr ticker statistics
  async get24hrStats(symbol) {
    try {
      const params = symbol ? { symbol } : {};
      const response = await this.client.get('/api/v3/ticker/24hr', { params });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance 24hr stats error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch 24hr statistics'
      };
    }
  }

  // Place a market order
  async placeMarketOrder(symbol, side, quantity, quoteOrderQty = null) {
    try {
      const params = {
        symbol,
        side, // BUY or SELL
        type: 'MARKET',
        ...(quoteOrderQty ? { quoteOrderQty } : { quantity })
      };

      const signedParams = this.signRequest(params);
      const response = await this.client.post('/api/v3/order', null, { 
        params: signedParams 
      });

      logger.info('Binance market order placed:', {
        symbol,
        side,
        orderId: response.data.orderId,
        executedQty: response.data.executedQty
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance market order error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.msg || 'Failed to place market order'
      };
    }
  }

  // Get order status
  async getOrderStatus(symbol, orderId) {
    try {
      const params = this.signRequest({ symbol, orderId });
      const response = await this.client.get('/api/v3/order', { params });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance order status error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.msg || 'Failed to get order status'
      };
    }
  }

  // Get trade history
  async getTradeHistory(symbol, limit = 500) {
    try {
      const params = this.signRequest({ symbol, limit });
      const response = await this.client.get('/api/v3/myTrades', { params });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance trade history error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to get trade history'
      };
    }
  }

  // Get deposit address
  async getDepositAddress(coin, network = null) {
    try {
      const params = { coin };
      if (network) params.network = network;
      
      const signedParams = this.signRequest(params);
      const response = await this.client.get('/sapi/v1/capital/deposit/address', { 
        params: signedParams 
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance deposit address error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.msg || 'Failed to get deposit address'
      };
    }
  }

  // Get deposit history
  async getDepositHistory(coin = null, status = null, startTime = null, endTime = null) {
    try {
      const params = {};
      if (coin) params.coin = coin;
      if (status !== null) params.status = status;
      if (startTime) params.startTime = startTime;
      if (endTime) params.endTime = endTime;
      
      const signedParams = this.signRequest(params);
      const response = await this.client.get('/sapi/v1/capital/deposit/hisrec', { 
        params: signedParams 
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance deposit history error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to get deposit history'
      };
    }
  }

  // Withdraw crypto
  async withdraw(coin, address, amount, network = null, name = null) {
    try {
      const params = {
        coin,
        address,
        amount
      };
      
      if (network) params.network = network;
      if (name) params.name = name;
      
      const signedParams = this.signRequest(params);
      const response = await this.client.post('/sapi/v1/capital/withdraw/apply', null, { 
        params: signedParams 
      });

      logger.info('Binance withdrawal initiated:', {
        coin,
        amount,
        address: address.substring(0, 10) + '...',
        withdrawId: response.data.id
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance withdrawal error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.msg || 'Withdrawal failed'
      };
    }
  }

  // Get withdrawal history
  async getWithdrawalHistory(coin = null, status = null, startTime = null, endTime = null) {
    try {
      const params = {};
      if (coin) params.coin = coin;
      if (status !== null) params.status = status;
      if (startTime) params.startTime = startTime;
      if (endTime) params.endTime = endTime;
      
      const signedParams = this.signRequest(params);
      const response = await this.client.get('/sapi/v1/capital/withdraw/history', { 
        params: signedParams 
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Binance withdrawal history error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to get withdrawal history'
      };
    }
  }

  // Convert crypto to fiat (sell)
  async sellCrypto(fromAsset, toAsset, fromAmount) {
    try {
      // This uses Binance Convert API
      const params = {
        fromAsset,
        toAsset,
        fromAmount
      };
      
      const signedParams = this.signRequest(params);
      const response = await this.client.post('/sapi/v1/convert/getQuote', null, { 
        params: signedParams 
      });

      if (response.data.quoteId) {
        // Accept the quote to execute the conversion
        const acceptParams = this.signRequest({ quoteId: response.data.quoteId });
        const acceptResponse = await this.client.post('/sapi/v1/convert/acceptQuote', null, { 
          params: acceptParams 
        });

        logger.info('Binance crypto sold:', {
          fromAsset,
          toAsset,
          fromAmount,
          toAmount: acceptResponse.data.toAmount,
          orderId: acceptResponse.data.orderId
        });

        return {
          success: true,
          data: acceptResponse.data
        };
      }

      return {
        success: false,
        error: 'Failed to get conversion quote'
      };
    } catch (error) {
      logger.error('Binance sell crypto error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.msg || 'Failed to sell crypto'
      };
    }
  }

  // Get wallet balances
  async getWalletBalances() {
    try {
      const params = this.signRequest();
      const response = await this.client.get('/sapi/v1/capital/config/getall', { params });

      // Filter to show only non-zero balances
      const balances = response.data.filter(coin => 
        parseFloat(coin.free) > 0 || parseFloat(coin.locked) > 0
      );

      return {
        success: true,
        data: balances
      };
    } catch (error) {
      logger.error('Binance wallet balances error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to get wallet balances'
      };
    }
  }
}

module.exports = new BinanceService();
