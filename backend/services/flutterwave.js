const axios = require('axios');
const crypto = require('crypto');
const logger = require('../utils/logger');

class FlutterwaveService {
  constructor() {
    this.secretKey = process.env.FLUTTERWAVE_SECRET_KEY;
    this.publicKey = process.env.FLUTTERWAVE_PUBLIC_KEY;
    this.baseURL = 'https://api.flutterwave.com/v3';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${this.secretKey}`,
        'Content-Type': 'application/json'
      }
    });
  }

  // Initialize payment
  async initializePayment(data) {
    try {
      const response = await this.client.post('/payments', {
        tx_ref: data.reference,
        amount: data.amount,
        currency: data.currency || 'NGN',
        redirect_url: data.callbackUrl,
        customer: {
          email: data.email,
          name: data.customerName,
          phonenumber: data.phoneNumber
        },
        customizations: {
          title: 'RequireNG',
          description: data.description || 'Payment for RequireNG services',
          logo: 'https://requireng.com/logo.png'
        },
        meta: {
          user_id: data.userId,
          transaction_type: data.transactionType,
          ...data.metadata
        }
      });

      logger.info('Flutterwave payment initialized:', {
        reference: data.reference,
        userId: data.userId
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Flutterwave initialization error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Payment initialization failed'
      };
    }
  }

  // Verify transaction
  async verifyTransaction(transactionId) {
    try {
      const response = await this.client.get(`/transactions/${transactionId}/verify`);
      
      logger.info('Flutterwave transaction verified:', {
        transactionId,
        status: response.data.data.status
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Flutterwave verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Transaction verification failed'
      };
    }
  }

  // Create transfer
  async createTransfer(data) {
    try {
      const response = await this.client.post('/transfers', {
        account_bank: data.bankCode,
        account_number: data.accountNumber,
        amount: data.amount,
        narration: data.narration || 'RequireNG Transfer',
        currency: 'NGN',
        reference: data.reference,
        callback_url: data.callbackUrl,
        debit_currency: 'NGN'
      });

      logger.info('Flutterwave transfer created:', {
        reference: data.reference,
        amount: data.amount,
        accountNumber: data.accountNumber
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Flutterwave transfer error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Transfer failed'
      };
    }
  }

  // Get banks list
  async getBanks(country = 'NG') {
    try {
      const response = await this.client.get(`/banks/${country}`);
      
      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Flutterwave banks fetch error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch banks list'
      };
    }
  }

  // Resolve account number
  async resolveAccount(accountNumber, bankCode) {
    try {
      const response = await this.client.post('/accounts/resolve', {
        account_number: accountNumber,
        account_bank: bankCode
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Flutterwave account resolution error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to resolve account number'
      };
    }
  }

  // Get exchange rates
  async getExchangeRates(from, to, amount) {
    try {
      const response = await this.client.get(
        `/transfers/rates?from=${from}&to=${to}&amount=${amount}`
      );

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Flutterwave exchange rate error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch exchange rates'
      };
    }
  }

  // Verify webhook signature
  verifyWebhookSignature(payload, signature) {
    const hash = crypto
      .createHmac('sha256', this.secretKey)
      .update(JSON.stringify(payload))
      .digest('hex');
    
    return hash === signature;
  }

  // Get transaction history
  async getTransactionHistory(page = 1, perPage = 20) {
    try {
      const response = await this.client.get(
        `/transactions?page=${page}&per_page=${perPage}`
      );

      return {
        success: true,
        data: response.data.data,
        meta: response.data.meta
      };
    } catch (error) {
      logger.error('Flutterwave transaction history error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch transaction history'
      };
    }
  }

  // Get balance
  async getBalance(currency = 'NGN') {
    try {
      const response = await this.client.get(`/balances/${currency}`);

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Flutterwave balance fetch error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch balance'
      };
    }
  }

  // Create virtual account
  async createVirtualAccount(data) {
    try {
      const response = await this.client.post('/virtual-account-numbers', {
        email: data.email,
        is_permanent: true,
        bvn: data.bvn,
        tx_ref: data.reference,
        phonenumber: data.phoneNumber,
        firstname: data.firstName,
        lastname: data.lastName,
        narration: 'RequireNG Virtual Account'
      });

      logger.info('Flutterwave virtual account created:', {
        reference: data.reference,
        email: data.email
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Flutterwave virtual account error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create virtual account'
      };
    }
  }
}

module.exports = new FlutterwaveService();
