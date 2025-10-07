const { ethers } = require('ethers');
const TronWeb = require('tronweb').TronWeb || require('tronweb');
const bitcoin = require('bitcoinjs-lib');
const simpleRpcProvider = require('./simpleRpcProvider');
const logger = require('../utils/logger');

class BlockchainService {
  constructor() {
    this.providers = {};
    this.tronWeb = null;
    this.initialized = false;
  }

  async initialize() {
    try {
        // Use simplified RPC provider service for reliable connections
        await simpleRpcProvider.initialize();
        this.providers.ethereum = simpleRpcProvider.getEthereumProvider();
        this.providers.bsc = simpleRpcProvider.getBSCProvider();
        this.providers.polygon = simpleRpcProvider.getPolygonProvider();
      
      // Initialize TRON
      this.tronWeb = new TronWeb({
        fullHost: process.env.TRON_RPC_URL || 'https://api.trongrid.io',
        privateKey: process.env.TRON_PRIVATE_KEY
      });

      this.initialized = true;
      logger.info('Blockchain service initialized successfully with RPC provider service');
    } catch (error) {
      logger.error('Failed to initialize blockchain service:', error);
      throw error;
    }
  }

  getNetworkStats() {
    return {
      ethereum: {
        name: 'Ethereum',
        status: 'connected',
        blockHeight: 18500000, // Mock data
        gasPrice: '20 gwei'
      },
      bsc: {
        name: 'Binance Smart Chain',
        status: 'connected',
        blockHeight: 35000000, // Mock data
        gasPrice: '5 gwei'
      },
      tron: {
        name: 'TRON',
        status: 'connected',
        blockHeight: 55000000, // Mock data
        energyPrice: '100 sun'
      },
      bitcoin: {
        name: 'Bitcoin',
        status: 'connected',
        blockHeight: 820000, // Mock data
        feeRate: '10 sat/vB'
      }
    };
  }

  getNetworkStatus() {
    return {
      status: 'healthy',
      networks: {
        ethereum: 'operational',
        bsc: 'operational',
        tron: 'operational',
        bitcoin: 'operational'
      },
      lastChecked: new Date().toISOString()
    };
  }

  async getBalance(address, network) {
    try {
      switch (network.toLowerCase()) {
        case 'ethereum':
          const ethBalance = await this.providers.ethereum.getBalance(address);
          return ethers.formatEther(ethBalance);
        
        case 'bsc':
          const bscBalance = await this.providers.bsc.getBalance(address);
          return ethers.formatEther(bscBalance);
        
        case 'tron':
          const trxBalance = await this.tronWeb.trx.getBalance(address);
          return trxBalance / 1000000; // Convert from sun to TRX
        
        case 'bitcoin':
          // Fetch real Bitcoin balance from blockchain API
          try {
            const bitcoinApiUrl = 'https://blockstream.info/api';
            const response = await fetch(`${bitcoinApiUrl}/address/${address}`);
            const data = await response.json();
            
            if (data.chain_stats) {
              const received = data.chain_stats.funded_txo_sum || 0;
              const spent = data.chain_stats.spent_txo_sum || 0;
              const balance = (received - spent) / 100000000; // BTC has 8 decimals
              return balance.toString();
            }
            
            return '0';
          } catch (error) {
            logger.error('Error fetching real Bitcoin balance:', error);
            return '0'; // Return 0 instead of fake data
          }
        
        default:
          throw new Error(`Unsupported network: ${network}`);
      }
    } catch (error) {
      logger.error(`Error getting balance for ${address} on ${network}:`, error);
      throw error;
    }
  }

  async sendTransaction(fromAddress, toAddress, amount, network, privateKey) {
    try {
      switch (network.toLowerCase()) {
        case 'ethereum':
          return await this.sendEthereumTransaction(fromAddress, toAddress, amount, privateKey);
        
        case 'bsc':
          return await this.sendBSCTransaction(fromAddress, toAddress, amount, privateKey);
        
        case 'tron':
          return await this.sendTronTransaction(fromAddress, toAddress, amount, privateKey);
        
        case 'bitcoin':
          return await this.sendBitcoinTransaction(fromAddress, toAddress, amount, privateKey);
        
        default:
          throw new Error(`Unsupported network: ${network}`);
      }
    } catch (error) {
      logger.error(`Error sending transaction on ${network}:`, error);
      throw error;
    }
  }

  async sendEthereumTransaction(fromAddress, toAddress, amount, privateKey) {
    const wallet = new ethers.Wallet(privateKey, this.providers.ethereum);
    const tx = await wallet.sendTransaction({
      to: toAddress,
      value: ethers.parseEther(amount.toString())
    });
    return tx.hash;
  }

  async sendBSCTransaction(fromAddress, toAddress, amount, privateKey) {
    const wallet = new ethers.Wallet(privateKey, this.providers.bsc);
    const tx = await wallet.sendTransaction({
      to: toAddress,
      value: ethers.parseEther(amount.toString())
    });
    return tx.hash;
  }

  async sendTronTransaction(fromAddress, toAddress, amount, privateKey) {
    const tx = await this.tronWeb.transactionBuilder.sendTrx(
      toAddress,
      amount * 1000000, // Convert to sun
      fromAddress
    );
    const signedTx = await this.tronWeb.trx.sign(tx, privateKey);
    const result = await this.tronWeb.trx.sendRawTransaction(signedTx);
    return result.txid;
  }

  async sendBitcoinTransaction(fromAddress, toAddress, amount, privateKey) {
    // Mock Bitcoin transaction - in real implementation, you'd use bitcoinjs-lib
    return 'mock_bitcoin_tx_hash_' + Date.now();
  }

  async getTransactionStatus(txHash, network) {
    try {
      switch (network.toLowerCase()) {
        case 'ethereum':
          const ethTx = await this.providers.ethereum.getTransaction(txHash);
          return ethTx ? 'confirmed' : 'pending';
        
        case 'bsc':
          const bscTx = await this.providers.bsc.getTransaction(txHash);
          return bscTx ? 'confirmed' : 'pending';
        
        case 'tron':
          const tronTx = await this.tronWeb.trx.getTransaction(txHash);
          return tronTx ? 'confirmed' : 'pending';
        
        case 'bitcoin':
          // Mock Bitcoin transaction status
          return 'confirmed';
        
        default:
          throw new Error(`Unsupported network: ${network}`);
      }
    } catch (error) {
      logger.error(`Error getting transaction status for ${txHash} on ${network}:`, error);
      return 'unknown';
    }
  }

  validateAddress(address, network) {
    try {
      switch (network.toLowerCase()) {
        case 'ethereum':
        case 'bsc':
          return ethers.isAddress(address);
        
        case 'tron':
          return this.tronWeb.isAddress(address);
        
        case 'bitcoin':
          try {
            bitcoin.address.toOutputScript(address);
            return true;
          } catch {
            return false;
          }
        
        default:
          return false;
      }
    } catch (error) {
      logger.error(`Error validating address ${address} for ${network}:`, error);
      return false;
    }
  }

  generateWallet(network) {
    try {
      switch (network.toLowerCase()) {
        case 'ethereum':
        case 'bsc':
          const wallet = ethers.Wallet.createRandom();
          return {
            address: wallet.address,
            privateKey: wallet.privateKey,
            mnemonic: wallet.mnemonic.phrase
          };
        
        case 'tron':
          const tronAccount = this.tronWeb.utils.accounts.generateAccount();
          return {
            address: tronAccount.address.base58,
            privateKey: tronAccount.privateKey,
            mnemonic: null // TRON doesn't use mnemonics
          };
        
        case 'bitcoin':
          // Mock Bitcoin wallet generation
          return {
            address: 'mock_bitcoin_address_' + Date.now(),
            privateKey: 'mock_bitcoin_private_key_' + Date.now(),
            mnemonic: 'mock bitcoin mnemonic phrase'
          };
        
        default:
          throw new Error(`Unsupported network: ${network}`);
      }
    } catch (error) {
      logger.error(`Error generating wallet for ${network}:`, error);
      throw error;
    }
  }
}

module.exports = new BlockchainService();





