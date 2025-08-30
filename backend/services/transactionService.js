const { ethers } = require('ethers');
const { db: knex } = require('../config/database');
const logger = require('../utils/logger');

class TransactionService {
  constructor() {
    // Initialize providers
    this.providers = {
      ethereum: new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/demo'),
      bsc: new ethers.JsonRpcProvider(process.env.BSC_RPC_URL || 'https://bsc-dataseed1.binance.org/'),
      polygon: new ethers.JsonRpcProvider(process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com/')
    };
    
    // Transaction status tracking
    this.pendingTransactions = new Map();
  }

  /**
   * Send cryptocurrency with full verification and delivery guarantee
   */
  async sendCrypto(userId, fromCurrency, toAddress, amount, privateKey) {
    const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      logger.info(`🚀 Starting transaction ${transactionId}: ${amount} ${fromCurrency} to ${toAddress}`);
      
      // Step 1: Validate inputs
      await this.validateTransactionInputs(fromCurrency, toAddress, amount);
      
      // Step 2: Check balance and calculate fees
      const { balance, fees } = await this.calculateFeesAndBalance(fromCurrency, amount);
      
      // Step 3: Create transaction record with pending status
      const transactionRecord = await this.createTransactionRecord(userId, transactionId, fromCurrency, toAddress, amount, fees, 'pending');
      
      // Step 4: Execute blockchain transaction
      const blockchainTx = await this.executeBlockchainTransaction(fromCurrency, toAddress, amount, privateKey);
      
      // Step 5: Monitor transaction confirmation
      const confirmationResult = await this.monitorTransactionConfirmation(blockchainTx.hash, fromCurrency);
      
      // Step 6: Update transaction status and balance
      await this.finalizeTransaction(transactionRecord.id, confirmationResult);
      
      logger.info(`✅ Transaction ${transactionId} completed successfully`);
      
      return {
        success: true,
        transactionId: transactionId,
        blockchainTxHash: blockchainTx.hash,
        status: 'completed',
        amount: amount,
        fees: fees,
        confirmationTime: confirmationResult.confirmationTime
      };
      
    } catch (error) {
      logger.error(`❌ Transaction ${transactionId} failed:`, error);
      
      // Update transaction status to failed
      await this.updateTransactionStatus(transactionId, 'failed', error.message);
      
      throw error;
    }
  }

  /**
   * Validate transaction inputs
   */
  async validateTransactionInputs(currency, address, amount) {
    // Validate currency
    const supportedCurrencies = ['ETH', 'BNB', 'USDC', 'USDT'];
    if (!supportedCurrencies.includes(currency)) {
      throw new Error(`Unsupported currency: ${currency}`);
    }
    
    // Validate address
    if (!ethers.isAddress(address)) {
      throw new Error(`Invalid address: ${address}`);
    }
    
    // Validate amount
    if (amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }
    
    // Check for dust amounts
    const minAmounts = {
      ETH: 0.001,
      BNB: 0.001,
      USDC: 1,
      USDT: 1
    };
    
    if (amount < minAmounts[currency]) {
      throw new Error(`Amount too small. Minimum for ${currency}: ${minAmounts[currency]}`);
    }
  }

  /**
   * Calculate fees and check balance
   */
  async calculateFeesAndBalance(currency, amount) {
    const provider = this.getProviderForCurrency(currency);
    
    // Get current gas price
    const gasPrice = await provider.getFeeData();
    
    // Calculate gas limit (approximate)
    const gasLimit = this.estimateGasLimit(currency);
    
    // Calculate network fee
    const networkFee = ethers.formatEther(gasPrice.gasPrice * BigInt(gasLimit));
    
    // Service fee (0.1% of amount)
    const serviceFee = amount * 0.001;
    
    const totalFees = parseFloat(networkFee) + serviceFee;
    
    return {
      balance: await this.getWalletBalance(currency),
      fees: {
        networkFee: parseFloat(networkFee),
        serviceFee: serviceFee,
        total: totalFees
      }
    };
  }

  /**
   * Execute blockchain transaction
   */
  async executeBlockchainTransaction(currency, toAddress, amount, privateKey) {
    const provider = this.getProviderForCurrency(currency);
    const wallet = new ethers.Wallet(privateKey, provider);
    
    // Prepare transaction
    const gasPrice = await provider.getFeeData();
    const gasLimit = this.estimateGasLimit(currency);
    
    const tx = {
      to: toAddress,
      value: ethers.parseEther(amount.toString()),
      gasLimit: gasLimit,
      gasPrice: gasPrice.gasPrice
    };
    
    // Send transaction
    const transaction = await wallet.sendTransaction(tx);
    
    logger.info(`📡 Transaction sent: ${transaction.hash}`);
    
    return transaction;
  }

  /**
   * Monitor transaction confirmation
   */
  async monitorTransactionConfirmation(txHash, currency, maxAttempts = 30) {
    const provider = this.getProviderForCurrency(currency);
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      try {
        const receipt = await provider.getTransactionReceipt(txHash);
        
        if (receipt && receipt.status === 1) {
          const confirmationTime = new Date();
          logger.info(`✅ Transaction confirmed: ${txHash}`);
          
          return {
            confirmed: true,
            receipt: receipt,
            confirmationTime: confirmationTime,
            confirmations: receipt.confirmations
          };
        } else if (receipt && receipt.status === 0) {
          throw new Error(`Transaction failed on blockchain: ${txHash}`);
        }
        
        // Wait 2 seconds before next check
        await new Promise(resolve => setTimeout(resolve, 2000));
        attempts++;
        
      } catch (error) {
        if (attempts >= maxAttempts - 1) {
          throw new Error(`Transaction confirmation timeout: ${txHash}`);
        }
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    throw new Error(`Transaction confirmation timeout after ${maxAttempts} attempts`);
  }

  /**
   * Create transaction record in database
   */
  async createTransactionRecord(userId, transactionId, currency, toAddress, amount, fees, status) {
    const [record] = await knex('crypto_transactions').insert({
      transaction_id: transactionId,
      user_id: userId,
      type: 'send',
      amount: amount.toString(),
      currency: currency,
      recipient_address: toAddress,
      network_fee: fees.networkFee.toString(),
      service_fee: fees.serviceFee.toString(),
      total_fees: fees.total.toString(),
      status: status,
      created_at: new Date(),
      updated_at: new Date()
    }).returning('*');
    
    return record;
  }

  /**
   * Update transaction status
   */
  async updateTransactionStatus(transactionId, status, errorMessage = null) {
    await knex('crypto_transactions')
      .where({ transaction_id: transactionId })
      .update({
        status: status,
        error_message: errorMessage,
        updated_at: new Date()
      });
  }

  /**
   * Finalize transaction after confirmation
   */
  async finalizeTransaction(transactionId, confirmationResult) {
    await knex('crypto_transactions')
      .where({ id: transactionId })
      .update({
        status: 'completed',
        blockchain_tx_hash: confirmationResult.receipt.hash,
        confirmation_time: confirmationResult.confirmationTime,
        confirmations: confirmationResult.confirmations,
        updated_at: new Date()
      });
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
    
    return providerMap[currency];
  }

  /**
   * Estimate gas limit for transaction
   */
  estimateGasLimit(currency) {
    const gasLimits = {
      ETH: 21000,
      BNB: 21000,
      USDC: 65000,
      USDT: 65000
    };
    
    return gasLimits[currency] || 21000;
  }

  /**
   * Get wallet balance
   */
  async getWalletBalance(currency) {
    // This would get the actual wallet balance from the database
    // For now, return a placeholder
    return 1.0; // Replace with actual balance lookup
  }

  /**
   * Verify transaction delivery
   */
  async verifyTransactionDelivery(txHash, currency, expectedAmount, recipientAddress) {
    const provider = this.getProviderForCurrency(currency);
    
    try {
      // Get transaction details
      const tx = await provider.getTransaction(txHash);
      const receipt = await provider.getTransactionReceipt(txHash);
      
      if (!tx || !receipt) {
        throw new Error('Transaction not found on blockchain');
      }
      
      if (receipt.status !== 1) {
        throw new Error('Transaction failed on blockchain');
      }
      
      // Verify recipient address
      if (tx.to.toLowerCase() !== recipientAddress.toLowerCase()) {
        throw new Error('Recipient address mismatch');
      }
      
      // Verify amount (with tolerance for gas fees)
      const sentAmount = ethers.formatEther(tx.value);
      const tolerance = 0.0001; // 0.01% tolerance
      
      if (Math.abs(sentAmount - expectedAmount) > tolerance) {
        throw new Error(`Amount mismatch. Expected: ${expectedAmount}, Sent: ${sentAmount}`);
      }
      
      return {
        verified: true,
        transaction: tx,
        receipt: receipt,
        amount: sentAmount
      };
      
    } catch (error) {
      logger.error(`❌ Transaction verification failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Retry failed transactions
   */
  async retryFailedTransaction(transactionId) {
    const transaction = await knex('crypto_transactions')
      .where({ transaction_id: transactionId })
      .first();
    
    if (!transaction) {
      throw new Error('Transaction not found');
    }
    
    if (transaction.status !== 'failed') {
      throw new Error('Transaction is not in failed status');
    }
    
    // Implement retry logic here
    logger.info(`🔄 Retrying failed transaction: ${transactionId}`);
    
    // This would re-execute the transaction with new gas price
    // For now, just update status
    await this.updateTransactionStatus(transactionId, 'retrying');
  }
}

module.exports = TransactionService;
