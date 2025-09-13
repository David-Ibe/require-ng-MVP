const { db: knex } = require('../config/database');
const logger = require('../utils/logger');

class TransactionService {
  constructor() {
    // Initialize transaction service
  }

  /**
   * Create a new transaction record
   */
  async createTransaction(transactionData) {
    try {
      logger.info('Creating transaction:', transactionData);

      const [transaction] = await knex('crypto_transactions').insert({
        user_id: transactionData.userId,
        wallet_id: transactionData.walletId,
        type: transactionData.type || 'transfer',
        amount: transactionData.amount.toString(),
        currency: transactionData.currency,
        recipient_address: transactionData.recipientAddress,
        status: transactionData.status || 'pending',
        transaction_hash: transactionData.transactionHash,
        created_at: new Date(),
        updated_at: new Date()
      }).returning('*');

      return transaction;

    } catch (error) {
      logger.error('Error creating transaction:', error);
      throw new Error('Failed to create transaction');
    }
  }

  /**
   * Get transactions for a user
   */
  async getUserTransactions(userId, limit = 50) {
    try {
      const transactions = await knex('crypto_transactions')
        .where({ user_id: userId })
        .orderBy('created_at', 'desc')
        .limit(limit);

      return transactions;

    } catch (error) {
      logger.error('Error getting user transactions:', error);
      throw new Error('Failed to retrieve transactions');
    }
  }

  /**
   * Update transaction status
   */
  async updateTransactionStatus(transactionId, status, transactionHash = null) {
    try {
      const updateData = {
        status,
        updated_at: new Date()
      };

      if (transactionHash) {
        updateData.transaction_hash = transactionHash;
      }

      const [transaction] = await knex('crypto_transactions')
        .where({ id: transactionId })
        .update(updateData)
        .returning('*');

      return transaction;

    } catch (error) {
      logger.error('Error updating transaction status:', error);
      throw new Error('Failed to update transaction');
    }
  }

  /**
   * Get transaction by hash
   */
  async getTransactionByHash(transactionHash) {
    try {
      const transaction = await knex('crypto_transactions')
        .where({ transaction_hash: transactionHash })
        .first();

      return transaction;

    } catch (error) {
      logger.error('Error getting transaction by hash:', error);
      throw new Error('Failed to retrieve transaction');
    }
  }
}

module.exports = TransactionService;