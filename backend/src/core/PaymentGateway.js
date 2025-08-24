/**
 * PAYMENT GATEWAY INTEGRATION CLASS
 * 
 * Handles all Nigerian fiat payment operations through Paystack/Flutterwave
 * Manages both on-ramp (user payments) and off-ramp (instant payouts)
 */

const axios = require('axios');
const crypto = require('crypto');
const logger = require('../utils/logger');

class PaymentGateway {
  constructor() {
    // Primary gateway (Paystack)
    this.paystack = {
      secretKey: process.env.PAYSTACK_SECRET_KEY,
      publicKey: process.env.PAYSTACK_PUBLIC_KEY,
      baseURL: 'https://api.paystack.co',
      client: axios.create({
        baseURL: 'https://api.paystack.co',
        headers: {
          'Authorization': `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      })
    };

    // Secondary gateway (Flutterwave)
    this.flutterwave = {
      secretKey: process.env.FLUTTERWAVE_SECRET_KEY,
      publicKey: process.env.FLUTTERWAVE_PUBLIC_KEY,
      baseURL: 'https://api.flutterwave.com/v3',
      client: axios.create({
        baseURL: 'https://api.flutterwave.com/v3',
        headers: {
          'Authorization': `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      })
    };

    // Gateway selection logic
    this.primaryGateway = 'paystack';
    this.fallbackGateway = 'flutterwave';
  }

  /**
   * INITIALIZE PAYMENT (FIAT ON-RAMP)
   * 
   * Creates payment session for user to fund their transaction
   */
  async initializePayment({ transactionId, userId, amount, currency, paymentMethod, callbackUrl }) {
    try {
      logger.info('Initializing payment', {
        transactionId,
        userId,
        amount,
        currency,
        gateway: this.primaryGateway
      });

      // Try primary gateway first
      let result = await this.initializeWithPaystack({
        transactionId,
        userId,
        amount,
        currency,
        paymentMethod,
        callbackUrl
      });

      // Fallback to secondary gateway if primary fails
      if (!result.success) {
        logger.warn('Primary gateway failed, trying fallback', {
          transactionId,
          primaryError: result.error
        });

        result = await this.initializeWithFlutterwave({
          transactionId,
          userId,
          amount,
          currency,
          paymentMethod,
          callbackUrl
        });
      }

      if (result.success) {
        logger.info('Payment initialization successful', {
          transactionId,
          gateway: result.gateway,
          reference: result.reference
        });
      }

      return result;

    } catch (error) {
      logger.error('Payment initialization failed', {
        transactionId,
        error: error.message,
        stack: error.stack
      });

      return {
        success: false,
        error: 'Payment initialization failed',
        details: error.message
      };
    }
  }

  /**
   * PAYSTACK PAYMENT INITIALIZATION
   */
  async initializeWithPaystack({ transactionId, userId, amount, currency, callbackUrl }) {
    try {
      // Get user details for payment
      const user = await this.getUserDetails(userId);
      
      const paymentData = {
        email: user.email,
        amount: Math.round(amount * 100), // Convert to kobo
        currency: currency || 'NGN',
        reference: `REQ_${transactionId}`,
        callback_url: callbackUrl,
        metadata: {
          user_id: userId,
          transaction_id: transactionId,
          transaction_type: 'require_ng_payment',
          custom_fields: [
            {
              display_name: 'Transaction ID',
              variable_name: 'transaction_id',
              value: transactionId
            }
          ]
        },
        channels: ['card', 'bank', 'ussd', 'qr', 'mobile_money', 'bank_transfer']
      };

      const response = await this.paystack.client.post('/transaction/initialize', paymentData);

      if (response.data.status) {
        return {
          success: true,
          gateway: 'paystack',
          reference: paymentData.reference,
          paymentUrl: response.data.data.authorization_url,
          accessCode: response.data.data.access_code
        };
      } else {
        return {
          success: false,
          error: response.data.message || 'Paystack initialization failed'
        };
      }

    } catch (error) {
      logger.error('Paystack initialization error', {
        error: error.response?.data || error.message
      });

      return {
        success: false,
        error: error.response?.data?.message || 'Paystack service error'
      };
    }
  }

  /**
   * FLUTTERWAVE PAYMENT INITIALIZATION
   */
  async initializeWithFlutterwave({ transactionId, userId, amount, currency, callbackUrl }) {
    try {
      const user = await this.getUserDetails(userId);
      
      const paymentData = {
        tx_ref: `REQ_${transactionId}`,
        amount: amount,
        currency: currency || 'NGN',
        redirect_url: callbackUrl,
        customer: {
          email: user.email,
          name: `${user.first_name} ${user.last_name}`,
          phonenumber: user.phone_number
        },
        customizations: {
          title: 'Require.ng Payment',
          description: 'Fund your Require.ng transaction',
          logo: 'https://requireng.com/logo.png'
        },
        meta: {
          user_id: userId,
          transaction_id: transactionId
        }
      };

      const response = await this.flutterwave.client.post('/payments', paymentData);

      if (response.data.status === 'success') {
        return {
          success: true,
          gateway: 'flutterwave',
          reference: paymentData.tx_ref,
          paymentUrl: response.data.data.link
        };
      } else {
        return {
          success: false,
          error: response.data.message || 'Flutterwave initialization failed'
        };
      }

    } catch (error) {
      logger.error('Flutterwave initialization error', {
        error: error.response?.data || error.message
      });

      return {
        success: false,
        error: error.response?.data?.message || 'Flutterwave service error'
      };
    }
  }

  /**
   * VERIFY PAYMENT
   * 
   * Confirms payment completion before proceeding with crypto operations
   */
  async verifyPayment(reference, gateway = null) {
    try {
      logger.info('Verifying payment', { reference, gateway });

      let result;

      // Auto-detect gateway from reference if not provided
      if (!gateway) {
        gateway = this.detectGatewayFromReference(reference);
      }

      if (gateway === 'paystack') {
        result = await this.verifyPaystackPayment(reference);
      } else if (gateway === 'flutterwave') {
        result = await this.verifyFlutterwavePayment(reference);
      } else {
        // Try both if gateway detection fails
        result = await this.verifyPaystackPayment(reference);
        if (!result.success) {
          result = await this.verifyFlutterwavePayment(reference);
        }
      }

      if (result.success) {
        logger.info('Payment verification successful', {
          reference,
          gateway: result.gateway,
          amount: result.amount,
          status: result.status
        });
      }

      return result;

    } catch (error) {
      logger.error('Payment verification failed', {
        reference,
        error: error.message
      });

      return {
        success: false,
        error: 'Payment verification failed'
      };
    }
  }

  async verifyPaystackPayment(reference) {
    try {
      const response = await this.paystack.client.get(`/transaction/verify/${reference}`);

      if (response.data.status && response.data.data.status === 'success') {
        return {
          success: true,
          gateway: 'paystack',
          status: 'success',
          amount: response.data.data.amount / 100, // Convert from kobo
          currency: response.data.data.currency,
          paidAt: response.data.data.paid_at,
          customerEmail: response.data.data.customer.email,
          metadata: response.data.data.metadata
        };
      } else {
        return {
          success: false,
          error: 'Payment not successful',
          status: response.data.data.status
        };
      }

    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Paystack verification error'
      };
    }
  }

  async verifyFlutterwavePayment(transactionId) {
    try {
      const response = await this.flutterwave.client.get(`/transactions/${transactionId}/verify`);

      if (response.data.status === 'success' && response.data.data.status === 'successful') {
        return {
          success: true,
          gateway: 'flutterwave',
          status: 'success',
          amount: response.data.data.amount,
          currency: response.data.data.currency,
          paidAt: response.data.data.created_at,
          customerEmail: response.data.data.customer.email,
          metadata: response.data.data.meta
        };
      } else {
        return {
          success: false,
          error: 'Payment not successful',
          status: response.data.data.status
        };
      }

    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Flutterwave verification error'
      };
    }
  }

  /**
   * INITIATE TRANSFER (FIAT OFF-RAMP)
   * 
   * Instant payout to user's bank account for crypto sales
   */
  async initiateTransfer({ transactionId, userId, amount, currency, bankAccount, reason }) {
    try {
      logger.info('Initiating instant transfer', {
        transactionId,
        userId,
        amount,
        currency,
        bankCode: bankAccount.bankCode
      });

      // Try primary gateway first
      let result = await this.initiatePaystackTransfer({
        transactionId,
        userId,
        amount,
        currency,
        bankAccount,
        reason
      });

      // Fallback to secondary gateway if primary fails
      if (!result.success) {
        logger.warn('Primary transfer failed, trying fallback', {
          transactionId,
          primaryError: result.error
        });

        result = await this.initiateFlutterwaveTransfer({
          transactionId,
          userId,
          amount,
          currency,
          bankAccount,
          reason
        });
      }

      if (result.success) {
        logger.info('Transfer initiation successful', {
          transactionId,
          gateway: result.gateway,
          reference: result.reference
        });
      }

      return result;

    } catch (error) {
      logger.error('Transfer initiation failed', {
        transactionId,
        error: error.message
      });

      return {
        success: false,
        error: 'Transfer initiation failed'
      };
    }
  }

  /**
   * PAYSTACK TRANSFER IMPLEMENTATION
   */
  async initiatePaystackTransfer({ transactionId, amount, bankAccount, reason }) {
    try {
      // Step 1: Create transfer recipient
      const recipientData = {
        type: 'nuban',
        name: bankAccount.accountName,
        account_number: bankAccount.accountNumber,
        bank_code: bankAccount.bankCode,
        currency: 'NGN'
      };

      const recipientResponse = await this.paystack.client.post('/transferrecipient', recipientData);

      if (!recipientResponse.data.status) {
        throw new Error(`Failed to create recipient: ${recipientResponse.data.message}`);
      }

      const recipientCode = recipientResponse.data.data.recipient_code;

      // Step 2: Initiate transfer
      const transferData = {
        source: 'balance',
        amount: Math.round(amount * 100), // Convert to kobo
        recipient: recipientCode,
        reason: reason || 'Require.ng crypto sale payout',
        reference: `PAYOUT_${transactionId}`
      };

      const transferResponse = await this.paystack.client.post('/transfer', transferData);

      if (transferResponse.data.status) {
        return {
          success: true,
          gateway: 'paystack',
          reference: transferData.reference,
          transferCode: transferResponse.data.data.transfer_code,
          status: transferResponse.data.data.status
        };
      } else {
        return {
          success: false,
          error: transferResponse.data.message
        };
      }

    } catch (error) {
      logger.error('Paystack transfer error', {
        error: error.response?.data || error.message
      });

      return {
        success: false,
        error: error.response?.data?.message || 'Paystack transfer failed'
      };
    }
  }

  /**
   * FLUTTERWAVE TRANSFER IMPLEMENTATION
   */
  async initiateFlutterwaveTransfer({ transactionId, amount, bankAccount, reason }) {
    try {
      const transferData = {
        account_bank: bankAccount.bankCode,
        account_number: bankAccount.accountNumber,
        amount: amount,
        narration: reason || 'Require.ng crypto sale payout',
        currency: 'NGN',
        reference: `PAYOUT_${transactionId}`,
        callback_url: `${process.env.API_BASE_URL}/webhooks/transfer-callback`,
        debit_currency: 'NGN'
      };

      const response = await this.flutterwave.client.post('/transfers', transferData);

      if (response.data.status === 'success') {
        return {
          success: true,
          gateway: 'flutterwave',
          reference: transferData.reference,
          transferId: response.data.data.id,
          status: response.data.data.status
        };
      } else {
        return {
          success: false,
          error: response.data.message
        };
      }

    } catch (error) {
      logger.error('Flutterwave transfer error', {
        error: error.response?.data || error.message
      });

      return {
        success: false,
        error: error.response?.data?.message || 'Flutterwave transfer failed'
      };
    }
  }

  /**
   * BANK ACCOUNT UTILITIES
   */
  async resolveAccountNumber(accountNumber, bankCode, gateway = 'paystack') {
    try {
      if (gateway === 'paystack') {
        const response = await this.paystack.client.get(
          `/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`
        );

        if (response.data.status) {
          return {
            success: true,
            accountName: response.data.data.account_name,
            accountNumber: response.data.data.account_number
          };
        }
      } else if (gateway === 'flutterwave') {
        const response = await this.flutterwave.client.post('/accounts/resolve', {
          account_number: accountNumber,
          account_bank: bankCode
        });

        if (response.data.status === 'success') {
          return {
            success: true,
            accountName: response.data.data.account_name,
            accountNumber: response.data.data.account_number
          };
        }
      }

      return {
        success: false,
        error: 'Account resolution failed'
      };

    } catch (error) {
      logger.error('Account resolution error', {
        accountNumber,
        bankCode,
        error: error.message
      });

      return {
        success: false,
        error: 'Account resolution service error'
      };
    }
  }

  async getBanksList(gateway = 'paystack') {
    try {
      let response;

      if (gateway === 'paystack') {
        response = await this.paystack.client.get('/bank?currency=NGN&perPage=100');
      } else if (gateway === 'flutterwave') {
        response = await this.flutterwave.client.get('/banks/NG');
      }

      if (response.data.status === 'success' || response.data.status) {
        return {
          success: true,
          banks: response.data.data
        };
      }

      return {
        success: false,
        error: 'Failed to fetch banks list'
      };

    } catch (error) {
      logger.error('Banks list fetch error', { error: error.message });
      return {
        success: false,
        error: 'Banks service error'
      };
    }
  }

  /**
   * WEBHOOK VERIFICATION
   */
  verifyWebhookSignature(payload, signature, gateway) {
    try {
      let hash;

      if (gateway === 'paystack') {
        hash = crypto
          .createHmac('sha512', this.paystack.secretKey)
          .update(JSON.stringify(payload))
          .digest('hex');
      } else if (gateway === 'flutterwave') {
        hash = crypto
          .createHmac('sha256', this.flutterwave.secretKey)
          .update(JSON.stringify(payload))
          .digest('hex');
      }

      return hash === signature;

    } catch (error) {
      logger.error('Webhook signature verification error', { error: error.message });
      return false;
    }
  }

  /**
   * UTILITY FUNCTIONS
   */
  detectGatewayFromReference(reference) {
    if (reference.includes('REQ_')) {
      return 'paystack'; // Default assumption
    }
    return 'flutterwave';
  }

  async getUserDetails(userId) {
    // This would fetch user details from your database
    const { db } = require('../config/database');
    return await db('users').where({ id: userId }).first();
  }

  /**
   * BALANCE AND MONITORING
   */
  async getAccountBalance(gateway = 'paystack') {
    try {
      let response;

      if (gateway === 'paystack') {
        response = await this.paystack.client.get('/balance');
      } else if (gateway === 'flutterwave') {
        response = await this.flutterwave.client.get('/balances/NGN');
      }

      if (response.data.status === 'success' || response.data.status) {
        return {
          success: true,
          balance: response.data.data
        };
      }

      return {
        success: false,
        error: 'Failed to fetch balance'
      };

    } catch (error) {
      logger.error('Balance fetch error', { gateway, error: error.message });
      return {
        success: false,
        error: 'Balance service error'
      };
    }
  }

  async getTransactionStatus(reference, gateway) {
    try {
      if (gateway === 'paystack') {
        return await this.verifyPaystackPayment(reference);
      } else if (gateway === 'flutterwave') {
        return await this.verifyFlutterwavePayment(reference);
      }

      return {
        success: false,
        error: 'Unknown gateway'
      };

    } catch (error) {
      logger.error('Transaction status check error', {
        reference,
        gateway,
        error: error.message
      });

      return {
        success: false,
        error: 'Status check failed'
      };
    }
  }
}

module.exports = PaymentGateway;
