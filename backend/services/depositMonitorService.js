const logger = require('../utils/logger');
const { ethers } = require('ethers');
const { supabaseAdmin } = require('../config/supabase');
const walletService = require('./walletService');

class DepositMonitorService {
  constructor() {
    this.isRunning = false;
    this.monitoringInterval = null;
    this.stats = {
      totalDeposits: 0,
      pendingDeposits: 0,
      confirmedDeposits: 0,
      failedDeposits: 0,
      lastProcessed: null
    };
    
    // Initialize providers for different networks with working public endpoints
    // TEMPORARY: Using free public RPCs due to invalid Infura key
    // TODO: Replace with valid Infura/Alchemy API keys for production
    this.providers = {
      BSC: new ethers.JsonRpcProvider('https://bsc-dataseed1.binance.org/'),
      ETH: new ethers.JsonRpcProvider('https://eth.llamarpc.com'),
      POLYGON: new ethers.JsonRpcProvider('https://polygon-rpc.com/')
    };
    
    // Track processed transactions to avoid duplicates
    this.processedTransactions = new Set();
  }

  async start() {
    try {
      if (this.isRunning) {
        logger.info('Deposit monitor service is already running');
        return;
      }

      this.isRunning = true;
      logger.info('Starting deposit monitor service...');

      // Start monitoring deposits every 30 seconds
      this.monitoringInterval = setInterval(async () => {
        await this.processDeposits();
      }, 30000);

      // Process deposits immediately on start
      await this.processDeposits();

      logger.info('Deposit monitor service started successfully');
    } catch (error) {
      logger.error('Failed to start deposit monitor service:', error);
      throw error;
    }
  }

  async stop() {
    try {
      if (!this.isRunning) {
        logger.info('Deposit monitor service is not running');
        return;
      }

      this.isRunning = false;

      if (this.monitoringInterval) {
        clearInterval(this.monitoringInterval);
        this.monitoringInterval = null;
      }

      logger.info('Deposit monitor service stopped successfully');
    } catch (error) {
      logger.error('Failed to stop deposit monitor service:', error);
      throw error;
    }
  }

  async processDeposits() {
    try {
      logger.info('🔍 Checking for new deposits...');
      
      // Get all user wallets that need monitoring (only supported currencies)
      const supportedCurrencies = ['BTC', 'ETH', 'BNB', 'LTC', 'USDT', 'USDT-ETH', 'USDT-BSC', 'USDT-TRON', 'SOL', 'XRP'];
      
      if (!supabaseAdmin) {
        logger.warn('Supabase not configured - skipping deposit monitoring');
        return;
      }
      
      const { data: wallets } = await supabaseAdmin
        .from('wallets')
        .select('*')
        .eq('wallet_type', 'crypto')
        .not('wallet_address', 'is', null)
        .not('crypto_type', 'is', null)
        .in('crypto_type', supportedCurrencies);
      
      let totalProcessed = 0;
      
      for (const wallet of wallets) {
        try {
          const deposits = await this.checkWalletForDeposits(wallet);
          totalProcessed += deposits.length;
          
          // Process each deposit
          for (const deposit of deposits) {
            await this.processDeposit(deposit);
          }
        } catch (error) {
          logger.error(`Error checking wallet ${wallet.wallet_address}:`, error);
        }
      }
      
      // Update stats
      this.stats.totalDeposits += totalProcessed;
      this.stats.lastProcessed = new Date();
      
      if (totalProcessed > 0) {
        logger.info(`✅ Processed ${totalProcessed} new deposits`);
      }
    } catch (error) {
      logger.error('Error processing deposits:', error);
    }
  }

  getStats() {
    return {
      ...this.stats,
      isRunning: this.isRunning,
      uptime: this.isRunning ? Date.now() - this.startTime : 0
    };
  }

  async getDepositHistory(userId, limit = 50) {
    try {
      // Mock deposit history - in real implementation, this would query the database
      const mockHistory = [
        {
          id: 'deposit_1',
          userId: userId,
          amount: 0.001,
          currency: 'BTC',
          status: 'confirmed',
          txHash: 'mock_tx_hash_1',
          timestamp: new Date(Date.now() - 3600000) // 1 hour ago
        },
        {
          id: 'deposit_2',
          userId: userId,
          amount: 0.005,
          currency: 'ETH',
          status: 'pending',
          txHash: 'mock_tx_hash_2',
          timestamp: new Date(Date.now() - 1800000) // 30 minutes ago
        }
      ];

      return mockHistory.slice(0, limit);
    } catch (error) {
      logger.error(`Error getting deposit history for user ${userId}:`, error);
      throw error;
    }
  }

  async validateDeposit(txHash, network) {
    try {
      // Mock deposit validation - in real implementation, this would:
      // 1. Check if transaction exists on blockchain
      // 2. Verify transaction details
      // 3. Check if deposit is already processed
      // 4. Validate amount and recipient address

      const mockValidation = {
        isValid: true,
        amount: 0.001,
        currency: 'BTC',
        recipient: 'mock_recipient_address',
        confirmations: 6,
        blockHeight: 820000,
        timestamp: new Date()
      };

      return mockValidation;
    } catch (error) {
      logger.error(`Error validating deposit ${txHash} on ${network}:`, error);
      throw error;
    }
  }

  async checkWalletForDeposits(wallet) {
    try {
      const deposits = [];
      const address = wallet.wallet_address;
      const currency = wallet.crypto_type;
      
      // Determine which provider to use based on currency
      let provider;
      let network;
      
      if (currency === 'BNB') {
        provider = this.providers.BSC;
        network = 'BSC';
      } else if (currency === 'ETH' || currency === 'USDT' || currency.startsWith('USDT-')) {
        provider = this.providers.ETH;
        network = 'ETH';
      } else if (currency === 'BTC') {
        // BTC uses a different approach - we'll check via a Bitcoin API
        return await this.checkBitcoinWalletForDeposits(wallet);
      } else if (currency === 'LTC') {
        // LTC uses a different approach - we'll check via BlockCypher API
        return await this.checkLitecoinWalletForDeposits(wallet);
      } else if (currency === 'SOL' || currency === 'XRP') {
        // SOL and XRP are not yet implemented for monitoring
        logger.debug(`Currency ${currency} monitoring not yet implemented, skipping...`);
        return deposits;
      } else {
        // For other unsupported currencies, just skip silently
        logger.debug(`Skipping monitoring for unsupported currency: ${currency}`);
        return deposits;
      }
      
      // Get recent transactions for this address
      const currentBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - 1000); // Check last 1000 blocks
      
      // For native tokens (BNB, ETH, MATIC), check balance changes
      if (['BNB', 'ETH', 'MATIC'].includes(currency)) {
        const balance = await provider.getBalance(address);
        const balanceEther = ethers.formatEther(balance);
        const currentBalance = parseFloat(balanceEther);
        
        // Check if balance has increased since last check
        const lastBalance = parseFloat(wallet.balance || '0');
        if (currentBalance > lastBalance) {
          const depositAmount = currentBalance - lastBalance;
          
          // Only process if deposit is significant (> 0.000001)
          if (depositAmount > 0.000001) {
            deposits.push({
              walletId: wallet.id,
              userId: wallet.user_id,
              address: address,
              currency: currency,
              amount: depositAmount,
              txHash: `balance_update_${Date.now()}`, // We don't have specific tx hash for balance updates
              blockNumber: currentBlock,
              network: network,
              timestamp: new Date()
            });
          }
        }
      }
      
      return deposits;
    } catch (error) {
      logger.error(`Error checking wallet ${wallet.wallet_address} for deposits:`, error);
      return [];
    }
  }

  /**
   * Check Bitcoin wallet for deposits using a public API
   */
  async checkBitcoinWalletForDeposits(wallet) {
    try {
      const deposits = [];
      const address = wallet.wallet_address;
      
      // Skip bech32 addresses for now as they may not be supported by the API
      if (address.startsWith('bc1')) {
        logger.warn(`Skipping bech32 Bitcoin address: ${address}`);
        return [];
      }
      
      // Use a public Bitcoin API to check balance
      const response = await fetch(`https://blockstream.info/api/address/${address}`);
      if (!response.ok) {
        if (response.status === 400) {
          logger.warn(`Bitcoin address format not supported by API: ${address}`);
          return [];
        }
        throw new Error(`Bitcoin API error: ${response.status}`);
      }
      
      const data = await response.json();
      const currentBalance = data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum;
      const currentBalanceBTC = currentBalance / 100000000; // Convert satoshis to BTC
      
      // Check if balance has increased since last check
      const lastBalance = parseFloat(wallet.balance || '0');
      if (currentBalanceBTC > lastBalance) {
        const depositAmount = currentBalanceBTC - lastBalance;
        
        // Only process if deposit is significant (> 0.00000001 BTC)
        if (depositAmount > 0.00000001) {
          deposits.push({
            walletId: wallet.id,
            userId: wallet.user_id,
            address: address,
            currency: 'BTC',
            amount: depositAmount,
            txHash: `btc_balance_update_${Date.now()}`,
            blockNumber: data.chain_stats.tx_count,
            network: 'BTC',
            timestamp: new Date()
          });
        }
      }
      
      return deposits;
    } catch (error) {
      logger.error(`Error checking Bitcoin wallet ${wallet.wallet_address}:`, error);
      return [];
    }
  }

  /**
   * Check Litecoin wallet for deposits using BlockCypher API
   */
  async checkLitecoinWalletForDeposits(wallet) {
    try {
      const deposits = [];
      const address = wallet.wallet_address;
      
      // Use BlockCypher API for Litecoin
      const response = await fetch(`https://api.blockcypher.com/v1/ltc/main/addrs/${address}/balance`);
      if (!response.ok) {
        if (response.status === 400) {
          logger.warn(`Litecoin address format not supported by API: ${address}`);
          return [];
        }
        throw new Error(`Litecoin API error: ${response.status}`);
      }
      
      const data = await response.json();
      const currentBalanceLTC = data.balance / 100000000; // Convert litoshis to LTC
      
      // Check if balance has increased since last check
      const lastBalance = parseFloat(wallet.balance || '0');
      if (currentBalanceLTC > lastBalance) {
        const depositAmount = currentBalanceLTC - lastBalance;
        
        // Only process if deposit is significant (> 0.00000001 LTC)
        if (depositAmount > 0.00000001) {
          deposits.push({
            walletId: wallet.id,
            userId: wallet.user_id,
            address: address,
            currency: 'LTC',
            amount: depositAmount,
            txHash: `ltc_balance_update_${Date.now()}`,
            blockNumber: data.n_tx,
            network: 'LTC',
            timestamp: new Date()
          });
        }
      }
      
      return deposits;
    } catch (error) {
      logger.error(`Error checking Litecoin wallet ${wallet.wallet_address}:`, error);
      return [];
    }
  }

  async processDeposit(deposit) {
    try {
      logger.info(`💰 Processing deposit: ${deposit.amount} ${deposit.currency} for user ${deposit.userId}`);
      
      // Check if we've already processed this deposit
      const depositKey = `${deposit.address}_${deposit.amount}_${deposit.txHash}`;
      if (this.processedTransactions.has(depositKey)) {
        logger.info(`Deposit already processed: ${depositKey}`);
        return;
      }
      
      // Update wallet balance
      const { data: wallet } = await supabaseAdmin
        .from('wallets')
        .select('*')
        .eq('id', deposit.walletId)
        .single();
      
      if (!wallet) {
        logger.error(`Wallet not found: ${deposit.walletId}`);
        return;
      }
      
      const currentBalance = parseFloat(wallet.balance || '0');
      const newBalance = currentBalance + deposit.amount;
      
      // Update wallet balance in database
      await supabaseAdmin
        .from('wallets')
        .update({
          balance: newBalance.toString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', deposit.walletId);
      
      // Create transaction record
      await supabaseAdmin
        .from('crypto_transactions')
        .insert({
          user_id: deposit.userId,
          wallet_id: deposit.walletId,
          type: 'deposit',
        amount: deposit.amount.toString(),
        currency: deposit.currency,
        recipient_address: null,
        network_fee: '0',
        service_fee: '0',
        total_fees: '0',
        status: 'completed',
        tx_hash: deposit.txHash,
        block_number: deposit.blockNumber,
        network: deposit.network || 'UNKNOWN',
        from_address: 'external',
        to_address: deposit.address,
        created_at: deposit.timestamp,
        updated_at: new Date()
      });
      
      // Mark as processed
      this.processedTransactions.add(depositKey);
      
      // Update stats
      this.stats.confirmedDeposits++;
      
      logger.info(`✅ Successfully processed deposit: ${deposit.amount} ${deposit.currency} for user ${deposit.userId}`);
      
      return {
        success: true,
        walletId: deposit.walletId,
        newBalance: newBalance,
        amount: deposit.amount,
        currency: deposit.currency
      };
    } catch (error) {
      logger.error(`Error processing deposit:`, error);
      this.stats.failedDeposits++;
      throw error;
    }
  }

  async getPendingDeposits() {
    try {
      // Mock pending deposits - in real implementation, this would query the database
      const mockPending = [
        {
          id: 'deposit_pending_1',
          userId: 'user_123',
          amount: 0.002,
          currency: 'ETH',
          status: 'pending',
          txHash: 'pending_tx_hash_1',
          timestamp: new Date(Date.now() - 600000) // 10 minutes ago
        }
      ];

      return mockPending;
    } catch (error) {
      logger.error('Error getting pending deposits:', error);
      throw error;
    }
  }

  async markDepositAsConfirmed(depositId, txHash) {
    try {
      // Mock deposit confirmation - in real implementation, this would update the database
      const mockResult = {
        success: true,
        depositId: depositId,
        txHash: txHash,
        confirmedAt: new Date()
      };

      logger.info(`Marked deposit ${depositId} as confirmed`);
      return mockResult;
    } catch (error) {
      logger.error(`Error marking deposit ${depositId} as confirmed:`, error);
      throw error;
    }
  }

  async markDepositAsFailed(depositId, reason) {
    try {
      // Mock deposit failure - in real implementation, this would update the database
      const mockResult = {
        success: true,
        depositId: depositId,
        reason: reason,
        failedAt: new Date()
      };

      logger.info(`Marked deposit ${depositId} as failed: ${reason}`);
      return mockResult;
    } catch (error) {
      logger.error(`Error marking deposit ${depositId} as failed:`, error);
      throw error;
    }
  }

  /**
   * Manually check a specific wallet for deposits (useful for immediate balance updates)
   */
  async checkWalletBalance(walletAddress, currency) {
    try {
      logger.info(`🔍 Manually checking balance for ${walletAddress} (${currency})`);
      
      // Find the wallet in database
      const { data: wallet } = await supabaseAdmin
        .from('wallets')
        .select('*')
        .eq('wallet_address', walletAddress)
        .eq('crypto_type', currency)
        .single();
      
      if (!wallet) {
        throw new Error(`Wallet not found: ${walletAddress} (${currency})`);
      }
      
      // Get current balance from blockchain
      let currentBalance;
      
      if (currency === 'BTC') {
        // Skip bech32 addresses for now as they may not be supported by the API
        if (walletAddress.startsWith('bc1')) {
          throw new Error(`Bech32 Bitcoin addresses are not supported by the current API: ${walletAddress}`);
        }
        
        // Use Bitcoin API with fallback
        const apis = [
          {
            name: 'BlockCypher',
            url: `https://api.blockcypher.com/v1/btc/main/addrs/${walletAddress}/balance`,
            parse: (data) => data.balance / 100000000
          },
          {
            name: 'Blockstream',
            url: `https://blockstream.info/api/address/${walletAddress}`,
            parse: (data) => {
              const balanceSatoshis = data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum;
              return balanceSatoshis / 100000000;
            }
          }
        ];

        let apiSuccess = false;
        for (const api of apis) {
          try {
            logger.info(`🔍 Trying ${api.name} API for BTC balance: ${walletAddress}`);
            
            const response = await fetch(api.url, {
              headers: { 'User-Agent': 'Require.ng/1.0' },
              timeout: 10000
            });
            
            if (!response.ok) {
              if (response.status === 429) {
                logger.warn(`⚠️ Rate limited by ${api.name} API, trying next...`);
                continue;
              }
              if (response.status === 400) {
                throw new Error(`Bitcoin address format not supported by API: ${walletAddress}`);
              }
              throw new Error(`Bitcoin API error: ${response.status}`);
            }
            
            const data = await response.json();
            currentBalance = api.parse(data);
            apiSuccess = true;
            logger.info(`✅ ${api.name} API success: ${currentBalance} BTC`);
            break;
            
          } catch (error) {
            logger.warn(`❌ ${api.name} API failed:`, error.message);
            continue;
          }
        }
        
        if (!apiSuccess) {
          throw new Error('All Bitcoin APIs failed due to rate limits or errors');
        }
      } else if (currency === 'LTC') {
        // Use BlockCypher API for Litecoin
        const response = await fetch(`https://api.blockcypher.com/v1/ltc/main/addrs/${walletAddress}/balance`);
        if (!response.ok) {
          if (response.status === 400) {
            throw new Error(`Litecoin address format not supported by API: ${walletAddress}`);
          }
          throw new Error(`Litecoin API error: ${response.status}`);
        }
        const data = await response.json();
        currentBalance = data.balance / 100000000; // Convert litoshis to LTC
      } else {
        // Use Ethereum-compatible networks
        let provider;
        if (currency === 'BNB') {
          provider = this.providers.BSC;
        } else if (currency === 'ETH' || currency === 'USDT') {
          provider = this.providers.ETH;
        } else {
          throw new Error(`Unsupported currency: ${currency}`);
        }
        
        const balance = await provider.getBalance(walletAddress);
        const balanceEther = ethers.formatEther(balance);
        currentBalance = parseFloat(balanceEther);
      }
      
      // Update wallet balance in database
      await supabaseAdmin
        .from('wallets')
        .update({
          balance: currentBalance.toString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', wallet.id);
      
      logger.info(`✅ Updated balance for ${walletAddress}: ${currentBalance} ${currency}`);
      
      return {
        success: true,
        address: walletAddress,
        currency: currency,
        balance: currentBalance,
        previousBalance: parseFloat(wallet.balance || '0')
      };
    } catch (error) {
      logger.error(`Error checking wallet balance for ${walletAddress}:`, error);
      throw error;
    }
  }
}

module.exports = new DepositMonitorService();





