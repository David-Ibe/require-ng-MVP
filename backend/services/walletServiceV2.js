const { Web3 } = require('web3');
const axios = require('axios');
const crypto = require('crypto');

/**
 * REBUILT WALLET SERVICE V2
 * 
 * Key Improvements:
 * 1. Single source of truth for balances
 * 2. Reliable RPC endpoints with fallbacks
 * 3. Proper error handling and validation
 * 4. Clear separation of simulated vs real transactions
 * 5. Automatic balance synchronization
 */

class WalletServiceV2 {
  constructor() {
    this.connections = {};
    this.initializeConnections();
  }

  /**
   * Initialize blockchain connections with reliable endpoints
   */
  initializeConnections() {
    // BSC Mainnet - Using reliable public endpoints
    try {
      this.connections.bsc = new Web3(process.env.BSC_RPC_URL || 'https://bsc.publicnode.com');
      console.log('✅ BSC connection initialized');
    } catch (error) {
      console.error('❌ Failed to initialize BSC connection:', error.message);
    }

    // Ethereum Mainnet - Using reliable public endpoints  
    try {
      this.connections.ethereum = new Web3(process.env.ETHEREUM_RPC_URL || 'https://ethereum.publicnode.com');
      console.log('✅ Ethereum connection initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Ethereum connection:', error.message);
    }

    // Polygon Mainnet
    try {
      this.connections.polygon = new Web3(process.env.POLYGON_RPC_URL || 'https://polygon.publicnode.com');
      console.log('✅ Polygon connection initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Polygon connection:', error.message);
    }
  }

  /**
   * Get the REAL on-chain balance for any address
   * This is the single source of truth for balances
   */
  async getRealBalance(address, currency) {
    try {
      switch (currency.toUpperCase()) {
        case 'BNB':
          return await this.getBSCBalance(address);
        case 'ETH':
          return await this.getEthereumBalance(address);
        case 'MATIC':
          return await this.getPolygonBalance(address);
        case 'USDT':
        case 'USDC':
          return await this.getERC20Balance(address, currency);
        default:
          console.warn(`⚠️ Balance check not implemented for ${currency}`);
          return 0;
      }
    } catch (error) {
      console.error(`❌ Error getting ${currency} balance for ${address}:`, error.message);
      return 0;
    }
  }

  /**
   * Get BSC (BNB) balance with fallback RPCs
   */
  async getBSCBalance(address) {
    const rpcUrls = [
      'https://bsc.publicnode.com',
      'https://bsc-dataseed1.binance.org/',
      'https://bsc-dataseed2.binance.org/',
      'https://rpc.ankr.com/bsc'
    ];

    for (let i = 0; i < rpcUrls.length; i++) {
      try {
        const web3 = new Web3(rpcUrls[i]);
        const balanceWei = await web3.eth.getBalance(address);
        const balanceBNB = web3.utils.fromWei(balanceWei, 'ether');
        console.log(`✅ BNB balance fetched from RPC ${i + 1}: ${balanceBNB} BNB`);
        return parseFloat(balanceBNB);
      } catch (error) {
        console.error(`❌ BSC RPC ${i + 1} failed:`, error.message);
        if (i === rpcUrls.length - 1) {
          console.error('❌ All BSC RPCs failed, returning 0');
          return 0;
        }
      }
    }
    return 0;
  }

  /**
   * Get Ethereum balance with fallback RPCs
   */
  async getEthereumBalance(address) {
    const rpcUrls = [
      'https://eth.llamarpc.com',
      'https://ethereum.publicnode.com',
      'https://rpc.ankr.com/eth',
      'https://eth.drpc.org'
    ];

    for (let i = 0; i < rpcUrls.length; i++) {
      try {
        const web3 = new Web3(rpcUrls[i]);
        const balanceWei = await web3.eth.getBalance(address);
        const balanceETH = web3.utils.fromWei(balanceWei, 'ether');
        console.log(`✅ ETH balance fetched from RPC ${i + 1}: ${balanceETH} ETH`);
        return parseFloat(balanceETH);
      } catch (error) {
        console.error(`❌ Ethereum RPC ${i + 1} failed:`, error.message);
        if (i === rpcUrls.length - 1) {
          console.error('❌ All Ethereum RPCs failed, returning 0');
          return 0;
        }
      }
    }
    return 0;
  }

  /**
   * Get Polygon balance with fallback RPCs
   */
  async getPolygonBalance(address) {
    const rpcUrls = [
      'https://polygon.llamarpc.com',
      'https://polygon-rpc.com/',
      'https://rpc.ankr.com/polygon',
      'https://polygon.drpc.org'
    ];

    for (let i = 0; i < rpcUrls.length; i++) {
      try {
        const web3 = new Web3(rpcUrls[i]);
        const balanceWei = await web3.eth.getBalance(address);
        const balanceMATIC = web3.utils.fromWei(balanceWei, 'ether');
        console.log(`✅ MATIC balance fetched from RPC ${i + 1}: ${balanceMATIC} MATIC`);
        return parseFloat(balanceMATIC);
      } catch (error) {
        console.error(`❌ Polygon RPC ${i + 1} failed:`, error.message);
        if (i === rpcUrls.length - 1) {
          console.error('❌ All Polygon RPCs failed, returning 0');
          return 0;
        }
      }
    }
    return 0;
  }

  /**
   * Get ERC20 token balance (USDT, USDC, etc.)
   */
  async getERC20Balance(address, token) {
    const tokenContracts = {
      'USDT': '0xdAC17F958D2ee523a2206206994597C13D831ec7', // Ethereum USDT
      // Canonical Ethereum USDC
      'USDC': '0xA0b86991C6218b36c1d19D4a2e9Eb0cE3606eB48'
    };

    const contractAddress = tokenContracts[token.toUpperCase()];
    if (!contractAddress) {
      console.warn(`⚠️ Token contract not found for ${token}`);
      return 0;
    }

    // ERC20 balanceOf ABI
    const balanceOfABI = [{
      "constant": true,
      "inputs": [{"name": "_owner", "type": "address"}],
      "name": "balanceOf",
      "outputs": [{"name": "balance", "type": "uint256"}],
      "type": "function"
    }];

    const rpcUrls = [
      'https://eth.llamarpc.com',
      'https://ethereum.publicnode.com',
      'https://rpc.ankr.com/eth'
    ];

    for (let i = 0; i < rpcUrls.length; i++) {
      try {
        const web3 = new Web3(rpcUrls[i]);
        const contract = new web3.eth.Contract(balanceOfABI, contractAddress);
        const balanceWei = await contract.methods.balanceOf(address).call();
        const balance = web3.utils.fromWei(balanceWei, 'ether');
        console.log(`✅ ${token} balance fetched from RPC ${i + 1}: ${balance} ${token}`);
        return parseFloat(balance);
      } catch (error) {
        console.error(`❌ ${token} RPC ${i + 1} failed:`, error.message);
        if (i === rpcUrls.length - 1) {
          console.error(`❌ All ${token} RPCs failed, returning 0`);
          return 0;
        }
      }
    }
    return 0;
  }

  /**
   * Synchronize wallet balance with blockchain
   * This updates the wallet's stored balance to match the real on-chain balance
   */
  async synchronizeBalance(wallet) {
    try {
      const realBalance = await this.getRealBalance(wallet.address, wallet.currency);
      
      // Update wallet with real balance
      wallet.balance = realBalance;
      wallet.onChainBalance = realBalance;
      wallet.availableBalance = realBalance;
      wallet.lastSyncAt = new Date().toISOString();
      
      console.log(`🔄 Synchronized ${wallet.currency} wallet: ${realBalance} ${wallet.currency}`);
      return wallet;
    } catch (error) {
      console.error(`❌ Failed to synchronize ${wallet.currency} wallet:`, error.message);
      return wallet;
    }
  }

  /**
   * Validate if a wallet has sufficient balance for a transaction
   */
  async validateTransaction(wallet, amount) {
    try {
      // Get the real on-chain balance
      const realBalance = await this.getRealBalance(wallet.address, wallet.currency);
      
      // Check if balance is sufficient (including gas fees)
      const gasBuffer = this.getGasBuffer(wallet.currency);
      const totalRequired = parseFloat(amount) + gasBuffer;
      
      if (realBalance < totalRequired) {
        return {
          valid: false,
          reason: `Insufficient balance. Available: ${realBalance} ${wallet.currency}, Required: ${totalRequired} ${wallet.currency} (including gas)`,
          availableBalance: realBalance,
          requiredAmount: totalRequired
        };
      }
      
      return {
        valid: true,
        availableBalance: realBalance,
        requiredAmount: totalRequired
      };
    } catch (error) {
      console.error(`❌ Failed to validate transaction:`, error.message);
      return {
        valid: false,
        reason: `Validation failed: ${error.message}`,
        availableBalance: 0,
        requiredAmount: parseFloat(amount)
      };
    }
  }

  /**
   * Get gas buffer for different currencies
   */
  getGasBuffer(currency) {
    const gasBuffers = {
      'BNB': 0.001,    // ~$0.30 at current prices
      'ETH': 0.005,    // ~$10 at current prices  
      'MATIC': 0.1,    // ~$0.10 at current prices
      'USDT': 0.001,   // For gas on native chain
      'USDC': 0.001    // For gas on native chain
    };
    
    return gasBuffers[currency.toUpperCase()] || 0.001;
  }

  /**
   * Create a new wallet address for testing
   * In production, this should use proper key management
   */
  generateTestWallet(currency) {
    const web3 = new Web3();
    const account = web3.eth.accounts.create();
    
    return {
      address: account.address,
      privateKey: account.privateKey,
      currency: currency.toUpperCase(),
      balance: 0,
      onChainBalance: 0,
      availableBalance: 0,
      isTestWallet: true,
      createdAt: new Date().toISOString()
    };
  }

  /**
   * Fund a test wallet with simulated tokens
   * This is for testing purposes only
   */
  async fundTestWallet(wallet, amount) {
    if (!wallet.isTestWallet) {
      throw new Error('Can only fund test wallets');
    }
    
    wallet.balance = parseFloat(amount);
    wallet.onChainBalance = parseFloat(amount);
    wallet.availableBalance = parseFloat(amount);
    wallet.lastFundedAt = new Date().toISOString();
    
    console.log(`💰 Funded test wallet ${wallet.address} with ${amount} ${wallet.currency}`);
    return wallet;
  }
}

module.exports = WalletServiceV2;







