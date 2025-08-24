const TronWeb = require('tronweb');
const logger = require('../utils/logger');

class TronService {
  constructor() {
    this.tronWeb = null;
    this.usdtContractAddress = process.env.USDT_CONTRACT_ADDRESS_TRC20 || 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
    this.usdtContract = null;
  }

  initialize() {
    if (!this.tronWeb) {
      this.tronWeb = new TronWeb({
        fullHost: process.env.TRON_NETWORK_URL || 'https://api.trongrid.io',
        privateKey: process.env.TRON_PRIVATE_KEY // Main wallet private key
      });
      this.initializeContract();
    }
  }

  async initializeContract() {
    try {
      this.usdtContract = await this.tronWeb.contract().at(this.usdtContractAddress);
      logger.info('TRON USDT contract initialized');
    } catch (error) {
      logger.error('Failed to initialize TRON USDT contract:', error);
    }
  }

  // Generate new wallet address
  async generateWallet() {
    try {
      this.initialize();
      const account = await this.tronWeb.createAccount();
      
      return {
        success: true,
        data: {
          address: account.address.base58,
          privateKey: account.privateKey,
          publicKey: account.publicKey
        }
      };
    } catch (error) {
      logger.error('TRON wallet generation error:', error);
      return {
        success: false,
        error: 'Failed to generate wallet'
      };
    }
  }

  // Get TRX balance
  async getTrxBalance(address) {
    try {
      this.initialize();
      const balance = await this.tronWeb.trx.getBalance(address);
      const balanceInTrx = this.tronWeb.fromSun(balance);
      
      return {
        success: true,
        data: {
          balance: balanceInTrx,
          balanceInSun: balance
        }
      };
    } catch (error) {
      logger.error('TRON TRX balance error:', error);
      return {
        success: false,
        error: 'Failed to get TRX balance'
      };
    }
  }

  // Get USDT balance
  async getUsdtBalance(address) {
    try {
      this.initialize();
      if (!this.usdtContract) {
        await this.initializeContract();
      }

      const balance = await this.usdtContract.balanceOf(address).call();
      const balanceInUsdt = this.tronWeb.toBigNumber(balance).dividedBy(1000000).toFixed(6);
      
      return {
        success: true,
        data: {
          balance: balanceInUsdt,
          balanceInSun: balance
        }
      };
    } catch (error) {
      logger.error('TRON USDT balance error:', error);
      return {
        success: false,
        error: 'Failed to get USDT balance'
      };
    }
  }

  // Send TRX
  async sendTrx(fromPrivateKey, toAddress, amount) {
    try {
      // Create temporary tronWeb instance with sender's private key
      const senderTronWeb = new TronWeb({
        fullHost: this.tronWeb.fullHost,
        privateKey: fromPrivateKey
      });

      const fromAddress = senderTronWeb.address.fromPrivateKey(fromPrivateKey);
      const amountInSun = senderTronWeb.toSun(amount);

      // Build transaction
      const transaction = await senderTronWeb.transactionBuilder.sendTrx(
        toAddress,
        amountInSun,
        fromAddress
      );

      // Sign transaction
      const signedTransaction = await senderTronWeb.trx.sign(transaction);

      // Broadcast transaction
      const result = await senderTronWeb.trx.sendRawTransaction(signedTransaction);

      if (result.result) {
        logger.info('TRON TRX transfer successful:', {
          txId: result.txid,
          from: fromAddress,
          to: toAddress,
          amount
        });

        return {
          success: true,
          data: {
            txId: result.txid,
            from: fromAddress,
            to: toAddress,
            amount,
            timestamp: Date.now()
          }
        };
      } else {
        return {
          success: false,
          error: result.code || 'Transaction failed'
        };
      }
    } catch (error) {
      logger.error('TRON TRX transfer error:', error);
      return {
        success: false,
        error: error.message || 'Failed to send TRX'
      };
    }
  }

  // Send USDT
  async sendUsdt(fromPrivateKey, toAddress, amount) {
    try {
      // Create temporary tronWeb instance with sender's private key
      const senderTronWeb = new TronWeb({
        fullHost: this.tronWeb.fullHost,
        privateKey: fromPrivateKey
      });

      const fromAddress = senderTronWeb.address.fromPrivateKey(fromPrivateKey);
      const amountInSun = senderTronWeb.toBigNumber(amount).multipliedBy(1000000);

      // Get contract instance
      const contract = await senderTronWeb.contract().at(this.usdtContractAddress);

      // Build transaction
      const transaction = await contract.transfer(toAddress, amountInSun).send();

      logger.info('TRON USDT transfer successful:', {
        txId: transaction,
        from: fromAddress,
        to: toAddress,
        amount
      });

      return {
        success: true,
        data: {
          txId: transaction,
          from: fromAddress,
          to: toAddress,
          amount,
          timestamp: Date.now()
        }
      };
    } catch (error) {
      logger.error('TRON USDT transfer error:', error);
      return {
        success: false,
        error: error.message || 'Failed to send USDT'
      };
    }
  }

  // Get transaction details
  async getTransaction(txId) {
    try {
      const transaction = await this.tronWeb.trx.getTransaction(txId);
      
      return {
        success: true,
        data: transaction
      };
    } catch (error) {
      logger.error('TRON get transaction error:', error);
      return {
        success: false,
        error: 'Failed to get transaction details'
      };
    }
  }

  // Get transaction info (confirmations, etc.)
  async getTransactionInfo(txId) {
    try {
      const transactionInfo = await this.tronWeb.trx.getTransactionInfo(txId);
      
      return {
        success: true,
        data: transactionInfo
      };
    } catch (error) {
      logger.error('TRON get transaction info error:', error);
      return {
        success: false,
        error: 'Failed to get transaction info'
      };
    }
  }

  // Monitor address for incoming transactions
  async getTransactionHistory(address, limit = 20, fingerprint = '') {
    try {
      const url = `${this.tronWeb.fullHost}/v1/accounts/${address}/transactions?limit=${limit}&fingerprint=${fingerprint}`;
      const response = await fetch(url);
      const data = await response.json();
      
      return {
        success: true,
        data: data.data || []
      };
    } catch (error) {
      logger.error('TRON transaction history error:', error);
      return {
        success: false,
        error: 'Failed to get transaction history'
      };
    }
  }

  // Validate TRON address
  isValidAddress(address) {
    this.initialize();
    return this.tronWeb.isAddress(address);
  }

  // Get current TRX price (for fee estimation)
  async getTrxPrice() {
    try {
      // This would typically call a price API
      // For now, we'll return a placeholder
      return {
        success: true,
        data: {
          price: 0.08, // USD
          currency: 'USD'
        }
      };
    } catch (error) {
      logger.error('TRON price fetch error:', error);
      return {
        success: false,
        error: 'Failed to get TRX price'
      };
    }
  }

  // Estimate transaction fee
  async estimateFee(fromAddress, toAddress, amount, type = 'TRX') {
    try {
      let fee = 0;
      
      if (type === 'TRX') {
        // TRX transfers typically cost ~1.1 TRX
        fee = 1.1;
      } else if (type === 'USDT') {
        // USDT transfers cost more, typically ~13-15 TRX
        fee = 14;
      }
      
      return {
        success: true,
        data: {
          fee,
          currency: 'TRX'
        }
      };
    } catch (error) {
      logger.error('TRON fee estimation error:', error);
      return {
        success: false,
        error: 'Failed to estimate fee'
      };
    }
  }
}

module.exports = new TronService();
