const { ethers } = require('ethers');
const { db: knex } = require('../config/database');
const logger = require('../utils/logger');

class TransactionMonitor {
  constructor() {
    this.isRunning = false;
    this.monitoringInterval = 30000; // Check every 30 seconds
    this.maxRetries = 3;
    
    // Initialize providers
    this.providers = {
      ethereum: new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/demo'),
      bsc: new ethers.JsonRpcProvider(process.env.BSC_RPC_URL || 'https://bsc-dataseed1.binance.org/'),
      polygon: new ethers.JsonRpcProvider(process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com/')
    };
  }

  /**
   * Start monitoring pending transactions
   */
  start() {
    if (this.isRunning) {
      logger.warn('Transaction monitor is already running');
      return;
    }

    this.isRunning = true;
    logger.info('🚀 Starting transaction monitor...');
    
    this.monitorPendingTransactions();
  }

  /**
   * Stop monitoring
   */
  stop() {
    this.isRunning = false;
    logger.info('🛑 Transaction monitor stopped');
  }

  /**
   * Monitor pending transactions
   */
  async monitorPendingTransactions() {
    while (this.isRunning) {
      try {
        await this.checkPendingTransactions();
        await this.retryFailedTransactions();
        
        // Wait before next check
        await new Promise(resolve => setTimeout(resolve, this.monitoringInterval));
        
      } catch (error) {
        logger.error('❌ Error in transaction monitor:', error);
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds on error
      }
    }
  }

  /**
   * Check all pending transactions
   */
  async checkPendingTransactions() {
    try {
      // Get all pending transactions
      const pendingTransactions = await knex('crypto_transactions')
        .whereIn('status', ['pending', 'processing'])
        .select('*');

      logger.info(`🔍 Checking ${pendingTransactions.length} pending transactions`);

      for (const transaction of pendingTransactions) {
        await this.checkTransactionStatus(transaction);
      }

    } catch (error) {
      logger.error('❌ Error checking pending transactions:', error);
    }
  }

  /**
   * Check status of a specific transaction
   */
  async checkTransactionStatus(transaction) {
    try {
      if (!transaction.blockchain_tx_hash) {
        logger.warn(`⚠️ Transaction ${transaction.transaction_id} has no blockchain hash`);
        return;
      }

      const provider = this.getProviderForCurrency(transaction.currency);
      
      // Get transaction receipt
      const receipt = await provider.getTransactionReceipt(transaction.blockchain_tx_hash);
      
      if (!receipt) {
        logger.info(`⏳ Transaction ${transaction.transaction_id} still pending on blockchain`);
        return;
      }

      if (receipt.status === 1) {
        // Transaction confirmed
        await this.updateTransactionAsConfirmed(transaction, receipt);
        logger.info(`✅ Transaction ${transaction.transaction_id} confirmed`);
        
      } else if (receipt.status === 0) {
        // Transaction failed
        await this.updateTransactionAsFailed(transaction, 'Transaction failed on blockchain');
        logger.error(`❌ Transaction ${transaction.transaction_id} failed on blockchain`);
      }

    } catch (error) {
      logger.error(`❌ Error checking transaction ${transaction.transaction_id}:`, error);
      
      // If we can't find the transaction, it might have been dropped
      if (error.message.includes('not found')) {
        await this.handleDroppedTransaction(transaction);
      }
    }
  }

  /**
   * Update transaction as confirmed
   */
  async updateTransactionAsConfirmed(transaction, receipt) {
    try {
      await knex('crypto_transactions')
        .where({ id: transaction.id })
        .update({
          status: 'completed',
          confirmation_time: new Date(),
          confirmations: receipt.confirmations || 0,
          gas_used: receipt.gasUsed?.toString(),
          block_number: receipt.blockNumber?.toString(),
          updated_at: new Date()
        });

      // Update wallet balance
      await this.updateWalletBalanceAfterTransaction(transaction);

    } catch (error) {
      logger.error(`❌ Error updating confirmed transaction ${transaction.transaction_id}:`, error);
    }
  }

  /**
   * Update transaction as failed
   */
  async updateTransactionAsFailed(transaction, errorMessage) {
    try {
      await knex('crypto_transactions')
        .where({ id: transaction.id })
        .update({
          status: 'failed',
          error_message: errorMessage,
          updated_at: new Date()
        });

    } catch (error) {
      logger.error(`❌ Error updating failed transaction ${transaction.transaction_id}:`, error);
    }
  }

  /**
   * Handle dropped transactions
   */
  async handleDroppedTransaction(transaction) {
    try {
      const retryCount = parseInt(transaction.retry_count || '0');
      
      if (retryCount < this.maxRetries) {
        // Mark for retry
        await knex('crypto_transactions')
          .where({ id: transaction.id })
          .update({
            status: 'retrying',
            retry_count: (retryCount + 1).toString(),
            last_retry_time: new Date(),
            updated_at: new Date()
          });

        logger.info(`🔄 Marking transaction ${transaction.transaction_id} for retry (attempt ${retryCount + 1})`);
        
      } else {
        // Max retries reached
        await this.updateTransactionAsFailed(transaction, 'Transaction dropped and max retries reached');
        logger.error(`❌ Transaction ${transaction.transaction_id} dropped after ${this.maxRetries} retries`);
      }

    } catch (error) {
      logger.error(`❌ Error handling dropped transaction ${transaction.transaction_id}:`, error);
    }
  }

  /**
   * Retry failed transactions
   */
  async retryFailedTransactions() {
    try {
      const retryTransactions = await knex('crypto_transactions')
        .where({ status: 'retrying' })
        .select('*');

      logger.info(`🔄 Found ${retryTransactions.length} transactions to retry`);

      for (const transaction of retryTransactions) {
        await this.retryTransaction(transaction);
      }

    } catch (error) {
      logger.error('❌ Error retrying failed transactions:', error);
    }
  }

  /**
   * Retry a specific transaction
   */
  async retryTransaction(transaction) {
    try {
      logger.info(`🔄 Retrying transaction ${transaction.transaction_id}`);
      
      // Get wallet and private key
      const wallet = await knex('wallets')
        .where({ user_id: transaction.user_id, crypto_type: transaction.currency })
        .first();

      if (!wallet) {
        await this.updateTransactionAsFailed(transaction, 'Wallet not found for retry');
        return;
      }

      // Decrypt private key (you'll need to implement this)
      // const privateKey = walletService.decryptPrivateKey(wallet.encrypted_private_key);
      
      // For now, just mark as failed
      await this.updateTransactionAsFailed(transaction, 'Retry not implemented yet');

    } catch (error) {
      logger.error(`❌ Error retrying transaction ${transaction.transaction_id}:`, error);
      await this.updateTransactionAsFailed(transaction, `Retry error: ${error.message}`);
    }
  }

  /**
   * Update wallet balance after successful transaction
   */
  async updateWalletBalanceAfterTransaction(transaction) {
    try {
      const wallet = await knex('wallets')
        .where({ user_id: transaction.user_id, crypto_type: transaction.currency })
        .first();

      if (!wallet) {
        logger.error(`❌ Wallet not found for transaction ${transaction.transaction_id}`);
        return;
      }

      // Calculate new balance
      const currentBalance = parseFloat(wallet.balance);
      const transactionAmount = parseFloat(transaction.amount);
      const totalFees = parseFloat(transaction.total_fees || '0');
      const newBalance = currentBalance - transactionAmount - totalFees;

      // Update wallet balance
      await knex('wallets')
        .where({ id: wallet.id })
        .update({
          balance: newBalance.toString(),
          updated_at: new Date()
        });

      logger.info(`💰 Updated wallet balance for transaction ${transaction.transaction_id}`);

    } catch (error) {
      logger.error(`❌ Error updating wallet balance for transaction ${transaction.transaction_id}:`, error);
    }
  }

  /**
   * Get provider for currency
   */
  getProviderForCurrency(currency) {
    const providerMap = {
      ETH: this.providers.ethereum,
      USDC: this.providers.ethereum,
      USDT: this.providers.ethereum,
      BNB: this.providers.bsc
    };
    
    return providerMap[currency] || this.providers.ethereum;
  }

  /**
   * Get transaction statistics
   */
  async getTransactionStats() {
    try {
      const stats = await knex('crypto_transactions')
        .select('status')
        .count('* as count')
        .groupBy('status');

      return stats.reduce((acc, stat) => {
        acc[stat.status] = parseInt(stat.count);
        return acc;
      }, {});

    } catch (error) {
      logger.error('❌ Error getting transaction stats:', error);
      return {};
    }
  }
}

module.exports = TransactionMonitor;
