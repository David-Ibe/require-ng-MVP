const { db: knex } = require('../config/database');
const logger = require('../utils/logger');
const { ethers } = require('ethers');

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

  /**
   * Select JSON-RPC provider based on currency
   */
  getProviderForCurrency(currency) {
    const upper = (currency || '').toUpperCase();
    switch (upper) {
      case 'BNB': {
        const url = 'https://bsc-dataseed1.binance.org/';
        return new ethers.JsonRpcProvider(url);
      }
      case 'ETH': {
        const url = 'https://eth.llamarpc.com';
        return new ethers.JsonRpcProvider(url);
      }
      default: {
        throw new Error(`Unsupported currency for on-chain send: ${upper}`);
      }
    }
  }

  /**
   * Send native crypto on supported chains (currently BNB, ETH)
   * Returns a structured result consumed by the wallets route
   */
  async sendCrypto(userId, currency, recipientAddress, amount, privateKey) {
    const upper = (currency || '').toUpperCase();
    if (!recipientAddress || !amount || !privateKey) {
      throw new Error('Missing parameters for sendCrypto');
    }
    if (amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    logger.info(`Broadcasting ${amount} ${upper} from user ${userId} to ${recipientAddress}`);

    // Create a pending DB record early (best-effort, wallet_id optional)
    let dbRecordId = null;
    try {
      const userWallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: upper })
        .first();
      const [pending] = await knex('crypto_transactions')
        .insert({
          user_id: userId,
          wallet_id: userWallet ? userWallet.id : null,
          type: 'transfer',
          amount: amount.toString(),
          currency: upper,
          recipient_address: recipientAddress,
          status: 'pending',
          created_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');
      dbRecordId = pending?.id || null;
    } catch (e) {
      logger.warn('Failed to create pending tx record (continuing): ' + e.message);
    }

    try {
      const provider = this.getProviderForCurrency(upper);
      const signer = new ethers.Wallet(privateKey, provider);

      // Fee data and gas estimate (native transfer)
      const feeData = await provider.getFeeData();
      const gasPrice = feeData.gasPrice || ethers.parseUnits('3', 'gwei');
      const gasLimit = 21000n;
      const valueWei = ethers.parseEther(String(amount));
      const networkFeeWei = gasPrice * gasLimit;

      const tx = await signer.sendTransaction({
        to: recipientAddress,
        value: valueWei,
        gasPrice,
        gasLimit
      });

      logger.info(`Broadcasted tx: ${tx.hash}`);

      // Persist hash
      if (dbRecordId) {
        await knex('crypto_transactions')
          .where({ id: dbRecordId })
          .update({ transaction_hash: tx.hash, updated_at: new Date() });
      }

      // Wait for 1 confirmation
      const receipt = await tx.wait(1);
      const minedBlock = receipt?.blockNumber;
      let confirmationTime = new Date();
      try {
        const blk = minedBlock ? await provider.getBlock(minedBlock) : null;
        if (blk?.timestamp) confirmationTime = new Date(blk.timestamp * 1000);
      } catch (_) {}

      // Mark completed
      if (dbRecordId) {
        await knex('crypto_transactions')
          .where({ id: dbRecordId })
          .update({ status: 'completed', updated_at: new Date() });
      }

      const fees = {
        network: Number(ethers.formatEther(networkFeeWei)),
        service: 0,
        total: Number(ethers.formatEther(networkFeeWei))
      };

      return {
        transactionId: tx.hash,
        blockchainTxHash: tx.hash,
        fees,
        status: 'completed',
        confirmationTime
      };
    } catch (error) {
      logger.error(`sendCrypto failed: ${error.message}`);
      if (dbRecordId) {
        try {
          await knex('crypto_transactions')
            .where({ id: dbRecordId })
            .update({ status: 'failed', updated_at: new Date() });
        } catch (_) {}
      }
      throw error;
    }
  }

  /**
   * Verify on-chain delivery for a transaction hash
   */
  async verifyTransactionDelivery(txHash, currency, expectedAmount, recipientAddress) {
    const upper = (currency || '').toUpperCase();
    const provider = this.getProviderForCurrency(upper);

    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) {
      return { delivered: false, status: 'pending', confirmations: 0 };
    }

    const tx = await provider.getTransaction(txHash);
    const valueEth = tx?.value ? Number(ethers.formatEther(tx.value)) : 0;
    const toMatches = (tx?.to || '').toLowerCase() === (recipientAddress || '').toLowerCase();
    const amountMatches = Math.abs(valueEth - Number(expectedAmount)) < 1e-9;

    return {
      delivered: toMatches && amountMatches && receipt.status === 1,
      status: receipt.status === 1 ? 'confirmed' : 'reverted',
      confirmations: receipt.confirmations || 0,
      actualAmount: valueEth,
      to: tx?.to,
      blockNumber: receipt.blockNumber
    };
  }
}

module.exports = TransactionService;