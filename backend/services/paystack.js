const axios = require('axios');
const crypto = require('crypto');
const logger = require('../utils/logger');

class PaystackService {
  constructor() {
    this.secretKey = process.env.PAYSTACK_SECRET_KEY;
    this.publicKey = process.env.PAYSTACK_PUBLIC_KEY;
    this.baseURL = 'https://api.paystack.co';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${this.secretKey}`,
        'Content-Type': 'application/json'
      }
    });
  }

  // Initialize transaction
  async initializeTransaction(data) {
    try {
      const response = await this.client.post('/transaction/initialize', {
        email: data.email,
        amount: Math.round(data.amount * 100), // Convert to kobo
        currency: data.currency || 'NGN',
        reference: data.reference,
        callback_url: data.callbackUrl,
        metadata: {
          user_id: data.userId,
          transaction_type: data.transactionType,
          ...data.metadata
        }
      });

      logger.info('Paystack transaction initialized:', {
        reference: data.reference,
        userId: data.userId
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Paystack initialization error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Transaction initialization failed'
      };
    }
  }

  // Verify transaction
  async verifyTransaction(reference) {
    try {
      const response = await this.client.get(`/transaction/verify/${reference}`);
      
      logger.info('Paystack transaction verified:', {
        reference,
        status: response.data.data.status
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Paystack verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Transaction verification failed'
      };
    }
  }

  // Create transfer recipient
  async createTransferRecipient(data) {
    try {
      const response = await this.client.post('/transferrecipient', {
        type: 'nuban',
        name: data.accountName,
        account_number: data.accountNumber,
        bank_code: data.bankCode,
        currency: 'NGN'
      });

      logger.info('Paystack transfer recipient created:', {
        recipientCode: response.data.data.recipient_code,
        accountNumber: data.accountNumber
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Paystack recipient creation error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create transfer recipient'
      };
    }
  }

  // Initiate transfer
  async initiateTransfer(data) {
    try {
      const response = await this.client.post('/transfer', {
        source: 'balance',
        amount: Math.round(data.amount * 100), // Convert to kobo
        recipient: data.recipientCode,
        reason: data.reason || 'RequireNG Transfer',
        reference: data.reference
      });

      logger.info('Paystack transfer initiated:', {
        reference: data.reference,
        amount: data.amount,
        recipient: data.recipientCode
      });

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Paystack transfer error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Transfer failed'
      };
    }
  }

  // Get banks list
  async getBanks() {
    try {
      const response = await this.client.get('/bank?currency=NGN&perPage=100');
      
      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Paystack banks fetch error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch banks list'
      };
    }
  }

  // Resolve account number
  async resolveAccountNumber(accountNumber, bankCode) {
    try {
      const response = await this.client.get(
        `/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`
      );

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Paystack account resolution error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to resolve account number'
      };
    }
  }

  // Verify webhook signature
  verifyWebhookSignature(payload, signature) {
    const hash = crypto
      .createHmac('sha512', this.secretKey)
      .update(JSON.stringify(payload))
      .digest('hex');
    
    return hash === signature;
  }

  // Get transaction history
  async getTransactionHistory(perPage = 50, page = 1) {
    try {
      const response = await this.client.get(
        `/transaction?perPage=${perPage}&page=${page}`
      );

      return {
        success: true,
        data: response.data.data,
        meta: response.data.meta
      };
    } catch (error) {
      logger.error('Paystack transaction history error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch transaction history'
      };
    }
  }

  // Get balance
  async getBalance() {
    try {
      const response = await this.client.get('/balance');

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      logger.error('Paystack balance fetch error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to fetch balance'
      };
    }
  }
}

module.exports = new PaystackService();
