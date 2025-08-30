const crypto = require('crypto');
const { ethers } = require('ethers');
const { db: knex } = require('../config/database');
const logger = require('../utils/logger');

class WalletService {
  constructor() {
    this.encryptionSecret = process.env.ENCRYPTION_SECRET || process.env.JWT_SECRET || 'requireng-wallet-secret-2024';
    
    // Initialize providers with fallback
    try {
      this.ethereumProvider = new ethers.JsonRpcProvider(
        process.env.ETHEREUM_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/demo'
      );
    } catch (error) {
      logger.warn('Failed to initialize Ethereum provider, using fallback');
      this.ethereumProvider = null;
    }

    try {
      this.bscProvider = new ethers.JsonRpcProvider(
        process.env.BSC_RPC_URL || 'https://bsc-dataseed1.binance.org/'
      );
    } catch (error) {
      logger.warn('Failed to initialize BSC provider, using fallback');
      this.bscProvider = null;
    }

    // Enhanced supported cryptocurrencies configuration with multi-network support
    this.supportedCryptos = {
      // Bitcoin
      BTC: {
        name: 'Bitcoin',
        symbol: 'BTC',
        decimals: 8,
        network: 'bitcoin',
        contractAddress: null,
        displayName: 'Bitcoin (BTC)',
        icon: '₿',
        color: 'bg-orange-100 text-orange-800',
        type: 'crypto'
      },
      
      // Ethereum
      ETH: {
        name: 'Ethereum',
        symbol: 'ETH',
        decimals: 18,
        network: 'ethereum',
        contractAddress: null,
        displayName: 'Ethereum (ETH)',
        icon: 'Ξ',
        color: 'bg-blue-100 text-blue-800',
        type: 'crypto'
      },
      
      // TRON
      TRX: {
        name: 'TRON',
        symbol: 'TRX',
        decimals: 6,
        network: 'tron',
        contractAddress: null,
        displayName: 'TRON (TRX)',
        icon: '⚡',
        color: 'bg-red-100 text-red-800',
        type: 'crypto'
      },
      
      // Binance Coin
      BNB: {
        name: 'Binance Coin',
        symbol: 'BNB',
        decimals: 18,
        network: 'bsc',
        contractAddress: null,
        displayName: 'Binance Coin (BNB)',
        icon: 'B',
        color: 'bg-yellow-100 text-yellow-800',
        type: 'crypto'
      },
      
      // USDC on Ethereum
      'USDC-ETH': {
        name: 'USD Coin (Ethereum)',
        symbol: 'USDC',
        decimals: 6,
        network: 'ethereum',
        contractAddress: '0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        displayName: 'USDC (ETH)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },
      
      // USDC on BSC
      'USDC-BSC': {
        name: 'USD Coin (BSC)',
        symbol: 'USDC',
        decimals: 18,
        network: 'bsc',
        contractAddress: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
        displayName: 'USDC (BSC)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },
      
      // USDC on TRON
      'USDC-TRON': {
        name: 'USD Coin (TRON)',
        symbol: 'USDC',
        decimals: 6,
        network: 'tron',
        contractAddress: 'TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8',
        displayName: 'USDC (TRON)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },
      
      // USDC on Bitcoin (wrapped)
      'USDC-BTC': {
        name: 'USD Coin (Bitcoin)',
        symbol: 'USDC',
        decimals: 8,
        network: 'bitcoin',
        contractAddress: null, // Wrapped USDC on Bitcoin
        displayName: 'USDC (BTC)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },
      
      // USDT on Ethereum
      'USDT-ETH': {
        name: 'Tether (Ethereum)',
        symbol: 'USDT',
        decimals: 6,
        network: 'ethereum',
        contractAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
        displayName: 'USDT (ETH)',
        icon: '₿',
        color: 'bg-gray-100 text-gray-800',
        type: 'stablecoin'
      },
      
      // USDT on BSC
      'USDT-BSC': {
        name: 'Tether (BSC)',
        symbol: 'USDT',
        decimals: 18,
        network: 'bsc',
        contractAddress: '0x55d398326f99059fF775485246999027B3197955',
        displayName: 'USDT (BSC)',
        icon: '₿',
        color: 'bg-gray-100 text-gray-800',
        type: 'stablecoin'
      },
      
      // USDT on TRON
      'USDT-TRON': {
        name: 'Tether (TRON)',
        symbol: 'USDT',
        decimals: 6,
        network: 'tron',
        contractAddress: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
        displayName: 'USDT (TRON)',
        icon: '₿',
        color: 'bg-gray-100 text-gray-800',
        type: 'stablecoin'
      }
    };

    // Fiat currencies support
    this.supportedFiat = {
      // Nigerian Naira
      NGN: {
        name: 'Nigerian Naira',
        symbol: 'NGN',
        decimals: 2,
        displayName: 'Nigerian Naira (NGN)',
        icon: '₦',
        color: 'bg-green-100 text-green-800',
        type: 'fiat',
        country: 'Nigeria',
        currencyCode: 'NGN'
      },
      
      // US Dollar
      USD: {
        name: 'US Dollar',
        symbol: 'USD',
        decimals: 2,
        displayName: 'US Dollar (USD)',
        icon: '$',
        color: 'bg-blue-100 text-blue-800',
        type: 'fiat',
        country: 'United States',
        currencyCode: 'USD'
      },
      
      // British Pound
      GBP: {
        name: 'British Pound',
        symbol: 'GBP',
        decimals: 2,
        displayName: 'British Pound (GBP)',
        icon: '£',
        color: 'bg-purple-100 text-purple-800',
        type: 'fiat',
        country: 'United Kingdom',
        currencyCode: 'GBP'
      },
      
      // Euro
      EUR: {
        name: 'Euro',
        symbol: 'EUR',
        decimals: 2,
        displayName: 'Euro (EUR)',
        icon: '€',
        color: 'bg-yellow-100 text-yellow-800',
        type: 'fiat',
        country: 'European Union',
        currencyCode: 'EUR'
      },
      
      // Canadian Dollar
      CAD: {
        name: 'Canadian Dollar',
        symbol: 'CAD',
        decimals: 2,
        displayName: 'Canadian Dollar (CAD)',
        icon: 'C$',
        color: 'bg-red-100 text-red-800',
        type: 'fiat',
        country: 'Canada',
        currencyCode: 'CAD'
      },
      
      // Australian Dollar
      AUD: {
        name: 'Australian Dollar',
        symbol: 'AUD',
        decimals: 2,
        displayName: 'Australian Dollar (AUD)',
        icon: 'A$',
        color: 'bg-orange-100 text-orange-800',
        type: 'fiat',
        country: 'Australia',
        currencyCode: 'AUD'
      }
    };

    // Combined assets (crypto + fiat)
    this.supportedAssets = {
      ...this.supportedCryptos,
      ...this.supportedFiat
    };
  }

  /**
   * Get or create user wallets
   */
  async getUserWallets(userId) {
    try {
      logger.info(`Getting wallets for user: ${userId}`);
      
      // Check if user has existing wallets
      const existingWallets = await knex('wallets')
        .where('user_id', userId)
        .select('*');

      if (existingWallets.length === 0) {
        logger.info(`No wallets found for user ${userId}, creating default wallets`);
        return await this.createDefaultWallets(userId);
      }

      logger.info(`Found ${existingWallets.length} existing wallets for user ${userId}`);
      return this.formatWalletsResponse(userId, existingWallets);

    } catch (error) {
      logger.error('Error getting user wallets:', error);
      throw new Error('Failed to retrieve wallet information');
    }
  }

  /**
   * Create default wallets for a new user
   * Creates wallets for crypto and fiat currencies
   */
  async createDefaultWallets(userId) {
    const defaultCryptos = ['BTC', 'ETH', 'TRX', 'BNB', 'USDC-ETH', 'USDC-BSC', 'USDC-TRON', 'USDC-BTC'];
    const defaultFiat = ['NGN', 'USD', 'GBP', 'EUR'];
    const createdWallets = [];

    try {
      // Create crypto wallets
      for (const cryptoType of defaultCryptos) {
        logger.info(`Creating ${cryptoType} wallet for user ${userId}`);
        
        const walletData = await this.generateWallet(cryptoType, userId);
        
        // IMPORTANT: Store wallet with permanent address
        const [wallet] = await knex('wallets').insert({
          user_id: userId,
          crypto_type: cryptoType,
          address: walletData.address, // This address will NEVER change
          encrypted_private_key: JSON.stringify(walletData.encryptedPrivateKey),
          network: walletData.network,
          balance: '0',
          wallet_type: 'crypto',
          currency: cryptoType,
          status: 'active',
          is_permanent: true, // Flag to ensure address never changes
          created_at: new Date(),
          updated_at: new Date()
        }).returning('*');
        
        createdWallets.push(wallet);
        logger.info(`Successfully created permanent ${cryptoType} wallet for user ${userId}: ${walletData.address}`);
      }

      // Create fiat wallets
      for (const fiatType of defaultFiat) {
        logger.info(`Creating ${fiatType} fiat wallet for user ${userId}`);
        
        const [fiatWallet] = await knex('wallets').insert({
          user_id: userId,
          crypto_type: fiatType,
          address: null, // Fiat wallets don't have blockchain addresses
          encrypted_private_key: null, // Fiat wallets don't have private keys
          network: 'fiat',
          balance: '0',
          wallet_type: 'fiat',
          currency: fiatType,
          status: 'active',
          is_permanent: true,
          created_at: new Date(),
          updated_at: new Date()
        }).returning('*');
        
        createdWallets.push(fiatWallet);
        logger.info(`Successfully created ${fiatType} fiat wallet for user ${userId}`);
      }

      return this.formatWalletsResponse(userId, createdWallets);

    } catch (error) {
      logger.error('Error creating default wallets:', error);
      throw new Error('Failed to create default wallets');
    }
  }

  /**
   * Generate a new wallet for a specific cryptocurrency
   * IMPORTANT: This generates a permanent wallet address that will never change
   */
  async generateWallet(cryptoType, userId) {
    try {
      const cryptoConfig = this.supportedCryptos[cryptoType];
      if (!cryptoConfig) {
        throw new Error(`Unsupported cryptocurrency: ${cryptoType}`);
      }

      let walletData = {};

      switch (cryptoConfig.network) {
        case 'ethereum':
        case 'bsc':
          walletData = await this.generateEthereumWallet();
          break;
        case 'bitcoin':
          walletData = await this.generateBitcoinWallet();
          break;
        case 'tron':
          walletData = await this.generateTronWallet();
          break;
        default:
          throw new Error(`Unsupported network: ${cryptoConfig.network}`);
      }

      // Encrypt the private key
      const encryptedPrivateKey = this.encryptPrivateKey(walletData.privateKey, userId);

      return {
        userId,
        cryptoType,
        address: walletData.address, // PERMANENT ADDRESS - NEVER CHANGES
        encryptedPrivateKey,
        network: cryptoConfig.network,
        createdAt: new Date(),
        balance: '0',
        lastUpdated: new Date(),
        isPermanent: true // Flag to ensure this address never changes
      };

    } catch (error) {
      logger.error(`Error generating wallet for ${cryptoType}:`, error);
      throw new Error(`Failed to generate ${cryptoType} wallet`);
    }
  }

  /**
   * Generate Ethereum wallet (works for both Ethereum and BSC)
   */
  async generateEthereumWallet() {
    try {
      const wallet = ethers.Wallet.createRandom();
      return {
        address: wallet.address,
        privateKey: wallet.privateKey,
        mnemonic: wallet.mnemonic?.phrase
      };
    } catch (error) {
      logger.error('Ethereum wallet generation failed:', error);
      // Fallback: generate mock Ethereum address
      const mockAddress = '0x' + crypto.randomBytes(20).toString('hex');
      const mockPrivateKey = '0x' + crypto.randomBytes(32).toString('hex');
      return {
        address: mockAddress,
        privateKey: mockPrivateKey,
        mnemonic: null
      };
    }
  }

  /**
   * Generate Bitcoin wallet
   */
  async generateBitcoinWallet() {
    try {
      // Generate a random private key
      const privateKey = crypto.randomBytes(32);
      const mockAddress = 'bc1' + crypto.randomBytes(20).toString('hex');
      
      return {
        address: mockAddress,
        privateKey: privateKey.toString('hex'),
        publicKey: crypto.randomBytes(33).toString('hex')
      };
    } catch (error) {
      logger.error('Bitcoin wallet generation failed:', error);
      // Fallback
      const mockAddress = 'bc1' + crypto.randomBytes(20).toString('hex');
      const mockPrivateKey = crypto.randomBytes(32).toString('hex');
      return {
        address: mockAddress,
        privateKey: mockPrivateKey,
        publicKey: crypto.randomBytes(33).toString('hex')
      };
    }
  }

  /**
   * Generate TRON wallet
   */
  async generateTronWallet() {
    try {
      // Generate mock TRON address for development
      const mockAddress = 'T' + crypto.randomBytes(20).toString('hex').toUpperCase();
      const mockPrivateKey = crypto.randomBytes(32).toString('hex');
      
      return {
        address: mockAddress,
        privateKey: mockPrivateKey,
        hexAddress: mockAddress
      };
    } catch (error) {
      logger.error('TRON wallet generation failed:', error);
      // Fallback
      const mockAddress = 'T' + crypto.randomBytes(20).toString('hex').toUpperCase();
      const mockPrivateKey = crypto.randomBytes(32).toString('hex');
      return {
        address: mockAddress,
        privateKey: mockPrivateKey,
        hexAddress: mockAddress
      };
    }
  }

  /**
   * Encrypt private key
   */
  encryptPrivateKey(privateKey, userId) {
    try {
      const algorithm = 'aes-256-cbc';
      const key = crypto.scryptSync(userId + this.encryptionSecret, 'salt', 32);
      const iv = crypto.randomBytes(16);
      
      const cipher = crypto.createCipheriv(algorithm, key, iv);
      let encrypted = cipher.update(privateKey, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      return {
        encrypted: encrypted,
        iv: iv.toString('hex')
      };
    } catch (error) {
      logger.error('Encryption failed:', error);
      throw new Error('Failed to encrypt private key');
    }
  }

  /**
   * Decrypt private key
   */
  decryptPrivateKey(encryptedData, userId) {
    try {
      const algorithm = 'aes-256-cbc';
      const key = crypto.scryptSync(userId + this.encryptionSecret, 'salt', 32);
      const iv = Buffer.from(encryptedData.iv, 'hex');
      
      const decipher = crypto.createDecipheriv(algorithm, key, iv);
      let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      logger.error('Decryption failed:', error);
      throw new Error('Failed to decrypt private key');
    }
  }

  /**
   * Format wallets response
   */
  formatWalletsResponse(userId, wallets) {
    return {
      userId,
      wallets: wallets.map(wallet => ({
        id: wallet.id,
        cryptoType: wallet.crypto_type,
        address: wallet.address,
        network: wallet.network,
        balance: wallet.balance,
        lastUpdated: wallet.updated_at,
        displayName: this.supportedCryptos[wallet.crypto_type]?.displayName || wallet.crypto_type,
        icon: this.supportedCryptos[wallet.crypto_type]?.icon || '₿',
        color: this.supportedCryptos[wallet.crypto_type]?.color || 'bg-gray-100 text-gray-800'
      }))
    };
  }

  /**
   * Get wallet balance with USD and NGN conversion
   */
  async getWalletBalanceWithConversion(userId, cryptoType) {
    try {
      console.log(`🔍 Getting balance for ${cryptoType} for user ${userId}`);
      
      const wallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .first();

      if (!wallet) {
        throw new Error(`Wallet not found for ${cryptoType}`);
      }

      console.log(`🔍 Found wallet for ${cryptoType}:`, JSON.stringify(wallet, null, 2));

      // Get real balance from blockchain
      const realBalance = await this.fetchBlockchainBalance(wallet.address, cryptoType);
      console.log(`🔍 Real balance for ${cryptoType}: ${realBalance}`);
      
      // Update stored balance if different
      if (realBalance !== wallet.balance) {
        await this.updateWalletBalance(userId, cryptoType, realBalance);
      }

      // Get live exchange rates for conversion
      const ExchangeRateService = require('./exchange-rates');
      const cryptoIdMapping = ExchangeRateService.getCryptoIdMapping();
      const cryptoId = cryptoIdMapping[cryptoType];
      
      console.log(`🔍 Crypto ID mapping for ${cryptoType}: ${cryptoId}`);

      let usdValue = 0;
      let ngnValue = 0;

      if (cryptoId) {
        try {
          usdValue = await ExchangeRateService.convertToUSD(cryptoId, realBalance);
          ngnValue = await ExchangeRateService.convertToNGN(cryptoId, realBalance);
          console.log(`🔍 Conversion for ${cryptoType}: USD=${usdValue}, NGN=${ngnValue}`);
        } catch (rateError) {
          logger.warn(`Rate conversion failed for ${cryptoType}, using fallback:`, rateError.message);
                     // Fallback calculation using static rates
           const fallbackRates = {
             'BTC': { usd: 85000, ngn: 85000 * 1600 },
             'ETH': { usd: 2800, ngn: 2800 * 1600 },
             'USDC': { usd: 1, ngn: 1600 },
             'USDC-ETH': { usd: 1, ngn: 1600 },
             'USDC-BSC': { usd: 1, ngn: 1600 },
             'USDC-TRON': { usd: 1, ngn: 1600 },
             'USDC-BTC': { usd: 1, ngn: 1600 },
             'USDT': { usd: 1, ngn: 1600 },
             'USDT-ETH': { usd: 1, ngn: 1600 },
             'USDT-BSC': { usd: 1, ngn: 1600 },
             'USDT-TRON': { usd: 1, ngn: 1600 },
             'BNB': { usd: 300, ngn: 300 * 1600 },
             'TRX': { usd: 0.08, ngn: 0.08 * 1600 }
           };
          
          const fallbackRate = fallbackRates[cryptoType] || { usd: 0, ngn: 0 };
          console.log(`🔍 Using fallback rate for ${cryptoType}:`, fallbackRate);
          usdValue = parseFloat(realBalance) * fallbackRate.usd;
          ngnValue = parseFloat(realBalance) * fallbackRate.ngn;
          console.log(`🔍 Fallback conversion for ${cryptoType}: USD=${usdValue}, NGN=${ngnValue}`);
        }
      }

      const result = {
        cryptoBalance: realBalance,
        usdValue: usdValue,
        ngnValue: ngnValue,
        lastUpdated: new Date()
      };
      
      console.log(`🔍 Final balance result for ${cryptoType}:`, JSON.stringify(result, null, 2));
      return result;

    } catch (error) {
      logger.error(`Error getting balance with conversion for ${cryptoType}:`, error);
      // Fallback to stored balance
      const wallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .first();
      
      return {
        cryptoBalance: wallet ? wallet.balance : '0',
        usdValue: 0,
        ngnValue: 0,
        lastUpdated: new Date(),
        error: error.message
      };
    }
  }

  /**
   * Get all user wallets with USD and NGN values
   */
  async getUserWalletsWithValues(userId) {
    try {
      const wallets = await this.getUserWallets(userId);
      console.log('🔍 getUserWallets result:', JSON.stringify(wallets, null, 2));
      
      // Get balances and conversions for all wallets
      const walletsWithValues = await Promise.all(
        wallets.wallets.map(async (wallet) => {
          console.log(`🔍 Processing wallet: ${wallet.cryptoType}`);
          const balanceData = await this.getWalletBalanceWithConversion(userId, wallet.cryptoType);
          console.log(`🔍 Balance data for ${wallet.cryptoType}:`, JSON.stringify(balanceData, null, 2));
          
          const result = {
            ...wallet,
            balance: balanceData.cryptoBalance, // Use cryptoBalance as the main balance
            cryptoBalance: balanceData.cryptoBalance,
            usdValue: balanceData.usdValue,
            ngnValue: balanceData.ngnValue,
            lastUpdated: balanceData.lastUpdated
          };
          console.log(`🔍 Final wallet result for ${wallet.cryptoType}:`, JSON.stringify(result, null, 2));
          return result;
        })
      );

      // Calculate totals
      const totalUSD = walletsWithValues.reduce((sum, wallet) => sum + (wallet.usdValue || 0), 0);
      const totalNGN = walletsWithValues.reduce((sum, wallet) => sum + (wallet.ngnValue || 0), 0);

      const finalResult = {
        userId,
        wallets: walletsWithValues,
        totalUSD: totalUSD,
        totalNGN: totalNGN,
        lastUpdated: new Date()
      };
      
      console.log('🔍 Final getUserWalletsWithValues result:', JSON.stringify(finalResult, null, 2));
      return finalResult;

    } catch (error) {
      logger.error('Error getting wallets with values:', error);
      throw new Error('Failed to get wallet information with conversions');
    }
  }

  /**
   * Validate wallet address permanence (ensure address never changes)
   */
  async validateWalletPermanence(userId, cryptoType) {
    try {
      const wallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .first();

      if (!wallet) {
        throw new Error(`Wallet not found for ${cryptoType}`);
      }

      // Check if wallet is marked as permanent
      if (!wallet.is_permanent) {
        logger.warn(`Wallet ${cryptoType} for user ${userId} is not marked as permanent`);
        // Update to permanent if not already
        await knex('wallets')
          .where({ user_id: userId, crypto_type: cryptoType })
          .update({ is_permanent: true });
      }

      return {
        address: wallet.address,
        isPermanent: true,
        cryptoType: wallet.crypto_type,
        network: wallet.network
      };

    } catch (error) {
      logger.error(`Error validating wallet permanence for ${cryptoType}:`, error);
      throw error;
    }
  }

  /**
   * CRITICAL: Ensure wallet address permanence for Require.ng consistency
   * This method validates that wallet addresses never change
   */
  async ensureWalletAddressPermanence(userId, cryptoType) {
    try {
      const wallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .first();

      if (!wallet) {
        throw new Error(`Wallet not found for ${cryptoType}`);
      }

      // CRITICAL: Log the permanent address for Require.ng consistency
      logger.info(`REQUIRE.NG PERMANENT WALLET: User ${userId}, ${cryptoType}: ${wallet.address}`);

      // Ensure wallet is marked as permanent
      if (!wallet.is_permanent) {
        logger.warn(`CRITICAL: Wallet ${cryptoType} for user ${userId} was not marked as permanent. Fixing...`);
        await knex('wallets')
          .where({ user_id: userId, crypto_type: cryptoType })
          .update({ 
            is_permanent: true,
            updated_at: new Date()
          });
        logger.info(`CRITICAL: Wallet ${cryptoType} for user ${userId} now marked as permanent`);
      }

      // Validate that the address format is correct for the network
      const isValidAddress = this.validateAddress(wallet.address, cryptoType);
      if (!isValidAddress) {
        logger.error(`CRITICAL: Invalid address format for ${cryptoType} wallet: ${wallet.address}`);
        throw new Error(`Invalid address format for ${cryptoType} wallet`);
      }

      return {
        address: wallet.address,
        isPermanent: true,
        cryptoType: wallet.crypto_type,
        network: wallet.network,
        createdAt: wallet.created_at,
        lastValidated: new Date()
      };

    } catch (error) {
      logger.error(`CRITICAL: Error ensuring wallet permanence for ${cryptoType}:`, error);
      throw error;
    }
  }

  /**
   * Get permanent wallet address (for Require.ng consistency)
   * This method ensures the address never changes
   */
  async getPermanentWalletAddress(userId, cryptoType) {
    try {
      const wallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .first();

      if (!wallet) {
        throw new Error(`Wallet not found for ${cryptoType}`);
      }

      // CRITICAL: Log the permanent address for Require.ng consistency
      logger.info(`REQUIRE.NG PERMANENT ADDRESS: User ${userId}, ${cryptoType}: ${wallet.address}`);

      return {
        address: wallet.address,
        cryptoType: wallet.crypto_type,
        network: wallet.network,
        isPermanent: wallet.is_permanent || true,
        createdAt: wallet.created_at
      };

    } catch (error) {
      logger.error(`Error getting permanent wallet address for ${cryptoType}:`, error);
      throw error;
    }
  }

  /**
   * Validate all wallet addresses for a user (for Require.ng consistency)
   */
  async validateAllWalletAddresses(userId) {
    try {
      const wallets = await knex('wallets')
        .where('user_id', userId)
        .select('*');

      const validationResults = [];

      for (const wallet of wallets) {
        try {
          // Ensure each wallet is permanent
          const validation = await this.ensureWalletAddressPermanence(userId, wallet.crypto_type);
          validationResults.push({
            cryptoType: wallet.crypto_type,
            address: wallet.address,
            network: wallet.network,
            isValid: true,
            isPermanent: true
          });
        } catch (error) {
          validationResults.push({
            cryptoType: wallet.crypto_type,
            address: wallet.address,
            network: wallet.network,
            isValid: false,
            error: error.message
          });
        }
      }

      logger.info(`REQUIRE.NG WALLET VALIDATION: User ${userId} - ${validationResults.length} wallets validated`);

      return {
        userId,
        validationResults,
        validatedAt: new Date()
      };

    } catch (error) {
      logger.error(`Error validating all wallet addresses for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * CRITICAL: Prevent any wallet address changes
   * This method should be called before any wallet operations
   */
  async preventAddressChanges(userId, cryptoType) {
    try {
      const wallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .first();

      if (!wallet) {
        throw new Error(`Wallet not found for ${cryptoType}`);
      }

      // CRITICAL: Log the permanent address to prevent changes
      logger.info(`REQUIRE.NG ADDRESS LOCK: User ${userId}, ${cryptoType}: ${wallet.address} - ADDRESS MUST NEVER CHANGE`);

      // Ensure wallet is marked as permanent and locked
      await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .update({ 
          is_permanent: true,
          status: 'active',
          updated_at: new Date()
        });

      return {
        address: wallet.address,
        isLocked: true,
        cryptoType: wallet.crypto_type,
        network: wallet.network,
        lockedAt: new Date()
      };

    } catch (error) {
      logger.error(`CRITICAL: Error preventing address changes for ${cryptoType}:`, error);
      throw error;
    }
  }

  /**
   * Update wallet balance
   */
  async updateWalletBalance(userId, cryptoType, newBalance) {
    try {
      await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .update({
          balance: newBalance.toString(),
          updated_at: new Date()
        });

      logger.info(`Updated ${cryptoType} balance for user ${userId}: ${newBalance}`);
    } catch (error) {
      logger.error(`Error updating balance for ${cryptoType}:`, error);
      throw new Error(`Failed to update ${cryptoType} balance`);
    }
  }

  /**
   * Validate wallet address
   */
  validateAddress(address, cryptoType) {
    try {
      const cryptoConfig = this.supportedCryptos[cryptoType];
      if (!cryptoConfig) {
        return false;
      }

      switch (cryptoConfig.network) {
        case 'ethereum':
        case 'bsc':
          return ethers.isAddress(address);
        case 'bitcoin':
          return address.startsWith('bc1') || address.startsWith('1') || address.startsWith('3');
        case 'tron':
          return address.startsWith('T') && address.length === 34;
        default:
          return false;
      }
    } catch (error) {
      return false;
    }
  }

  /**
   * Fetch real balance from blockchain
   */
  async fetchBlockchainBalance(address, cryptoType) {
    try {
      const cryptoConfig = this.supportedCryptos[cryptoType];
      if (!cryptoConfig) {
        throw new Error(`Unsupported cryptocurrency: ${cryptoType}`);
      }

      switch (cryptoConfig.network) {
        case 'ethereum':
          return await this.fetchEthereumBalance(address, cryptoType);
        case 'bsc':
          return await this.fetchBSCBalance(address, cryptoType);
        case 'tron':
          return await this.fetchTronBalance(address, cryptoType);
        case 'bitcoin':
          return await this.fetchBitcoinBalance(address);
        default:
          throw new Error(`Unsupported network: ${cryptoConfig.network}`);
      }
    } catch (error) {
      logger.error(`Error fetching blockchain balance for ${cryptoType}:`, error);
      return '0';
    }
  }

  /**
   * Fetch Ethereum balance
   */
  async fetchEthereumBalance(address, cryptoType) {
    try {
      if (!this.ethereumProvider) {
        throw new Error('Ethereum provider not available');
      }

      if (cryptoType === 'ETH') {
        const balance = await this.ethereumProvider.getBalance(address);
        return ethers.formatEther(balance);
      } else if (cryptoType === 'USDC-ETH') {
        // USDC contract on Ethereum
        const contractAddress = '0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
        const abi = ['function balanceOf(address) view returns (uint256)'];
        const contract = new ethers.Contract(contractAddress, abi, this.ethereumProvider);
        const balance = await contract.balanceOf(address);
        return ethers.formatUnits(balance, 6); // USDC has 6 decimals
      } else if (cryptoType === 'USDT-ETH') {
        // USDT contract on Ethereum
        const contractAddress = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
        const abi = ['function balanceOf(address) view returns (uint256)'];
        const contract = new ethers.Contract(contractAddress, abi, this.ethereumProvider);
        const balance = await contract.balanceOf(address);
        return ethers.formatUnits(balance, 6); // USDT has 6 decimals
      }
      
      return '0';
    } catch (error) {
      logger.error('Error fetching Ethereum balance:', error);
      return '0';
    }
  }

  /**
   * Fetch BSC balance
   */
  async fetchBSCBalance(address, cryptoType) {
    try {
      if (!this.bscProvider) {
        throw new Error('BSC provider not available');
      }

      logger.info(`Fetching BSC balance for ${cryptoType} at address: ${address}`);

      if (cryptoType === 'BNB') {
        const balance = await this.bscProvider.getBalance(address);
        const formattedBalance = ethers.formatEther(balance);
        logger.info(`BNB balance for ${address}: ${formattedBalance}`);
        return formattedBalance;
      } else if (cryptoType === 'USDC-BSC') {
        // USDC contract on BSC
        const contractAddress = '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d';
        const abi = ['function balanceOf(address) view returns (uint256)'];
        const contract = new ethers.Contract(contractAddress, abi, this.bscProvider);
        const balance = await contract.balanceOf(address);
        const formattedBalance = ethers.formatUnits(balance, 18); // USDC on BSC has 18 decimals
        logger.info(`USDC-BSC balance for ${address}: ${formattedBalance}`);
        return formattedBalance;
      } else if (cryptoType === 'USDT-BSC') {
        // USDT contract on BSC
        const contractAddress = '0x55d398326f99059fF775485246999027B3197955';
        const abi = ['function balanceOf(address) view returns (uint256)'];
        const contract = new ethers.Contract(contractAddress, abi, this.bscProvider);
        const balance = await contract.balanceOf(address);
        const formattedBalance = ethers.formatUnits(balance, 18); // USDT on BSC has 18 decimals
        logger.info(`USDT-BSC balance for ${address}: ${formattedBalance}`);
        return formattedBalance;
      }
      
      return '0';
    } catch (error) {
      logger.error(`Error fetching BSC balance for ${cryptoType}:`, error);
      return '0';
    }
  }

  /**
   * Fetch TRON balance
   */
  async fetchTronBalance(address, cryptoType) {
    try {
      // Use TRON API to fetch real balance
      const tronApiUrl = 'https://api.trongrid.io';
      
      if (cryptoType === 'TRX') {
        // Fetch TRX balance
        const response = await fetch(`${tronApiUrl}/v1/accounts/${address}`);
        const data = await response.json();
        
        if (data.data && data.data[0]) {
          const balance = data.data[0].balance || 0;
          return (balance / 1000000).toString(); // TRX has 6 decimals
        }
      } else if (cryptoType === 'USDC-TRON') {
        // Fetch USDC balance on TRON
        const contractAddress = 'TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8';
        const response = await fetch(`${tronApiUrl}/v1/accounts/${address}/tokens/trc20/${contractAddress}`);
        const data = await response.json();
        
        if (data.data && data.data[0]) {
          const balance = data.data[0].balance || 0;
          return (balance / 1000000).toString(); // USDC has 6 decimals
        }
      }
      
      return '0';
    } catch (error) {
      logger.error('Error fetching TRON balance:', error);
      return '0';
    }
  }

  /**
   * Fetch Bitcoin balance
   */
  async fetchBitcoinBalance(address) {
    try {
      // Use Bitcoin API to fetch real balance
      const bitcoinApiUrl = 'https://blockstream.info/api';
      
      // Get address info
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
      logger.error('Error fetching Bitcoin balance:', error);
      return '0';
    }
  }

  /**
   * Get supported cryptocurrencies
   */
  getSupportedCryptos() {
    return Object.keys(this.supportedCryptos).map(symbol => ({
      symbol,
      name: this.supportedCryptos[symbol].name,
      network: this.supportedCryptos[symbol].network,
      decimals: this.supportedCryptos[symbol].decimals,
      displayName: this.supportedCryptos[symbol].displayName,
      icon: this.supportedCryptos[symbol].icon,
      color: this.supportedCryptos[symbol].color
    }));
  }

  /**
   * Get crypto configuration
   */
  getCryptoConfig(cryptoType) {
    return this.supportedCryptos[cryptoType];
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
   * Convert between currencies using live exchange rates
   */
  async convertCurrency(fromCurrency, toCurrency, amount) {
    try {
      logger.info(`Converting ${amount} ${fromCurrency} to ${toCurrency}`);
      
      // Get live exchange rates
      const rates = await this.getLiveExchangeRates();
      
      if (!rates[fromCurrency] || !rates[toCurrency]) {
        throw new Error(`Exchange rate not available for ${fromCurrency} or ${toCurrency}`);
      }
      
      // Convert using USD as base
      const usdAmount = amount * rates[fromCurrency];
      const convertedAmount = usdAmount / rates[toCurrency];
      
      logger.info(`Converted ${amount} ${fromCurrency} = ${convertedAmount} ${toCurrency}`);
      
      return {
        fromCurrency,
        toCurrency,
        fromAmount: amount,
        toAmount: convertedAmount,
        rate: rates[fromCurrency] / rates[toCurrency],
        timestamp: new Date()
      };
      
    } catch (error) {
      logger.error(`Currency conversion failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get live exchange rates
   */
  async getLiveExchangeRates() {
    try {
      // This would integrate with your exchange rate service
      // For now, return sample rates
      return {
        USD: 1,
        NGN: 1531.69,
        GBP: 0.741,
        EUR: 0.856,
        CAD: 1.35,
        AUD: 1.52,
        BTC: 0.000024,
        ETH: 0.00041,
        BNB: 0.0032,
        TRX: 12.5,
        'USDC-ETH': 1,
        'USDT-ETH': 1
      };
    } catch (error) {
      logger.error('Failed to get exchange rates:', error);
      throw error;
    }
  }

  /**
   * Process fiat deposit via payment gateway
   */
  async processFiatDeposit(userId, currency, amount, paymentMethod, paymentReference) {
    try {
      logger.info(`Processing fiat deposit: ${amount} ${currency} for user ${userId}`);
      
      // Validate currency
      if (!this.supportedFiat[currency]) {
        throw new Error(`Unsupported fiat currency: ${currency}`);
      }
      
      // Verify payment with payment gateway (Paystack)
      const paymentVerified = await this.verifyPaymentWithGateway(paymentReference);
      
      if (!paymentVerified) {
        throw new Error('Payment verification failed');
      }
      
      // Update fiat wallet balance
      const wallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: currency, wallet_type: 'fiat' })
        .first();
      
      if (!wallet) {
        throw new Error(`Fiat wallet not found for ${currency}`);
      }
      
      const currentBalance = parseFloat(wallet.balance);
      const newBalance = currentBalance + parseFloat(amount);
      
      await knex('wallets')
        .where({ id: wallet.id })
        .update({
          balance: newBalance.toString(),
          updated_at: new Date()
        });
      
      // Create transaction record
      await knex('crypto_transactions').insert({
        user_id: userId,
        wallet_id: wallet.id,
        type: 'deposit',
        amount: amount.toString(),
        currency: currency,
        recipient_address: null,
        network_fee: '0',
        service_fee: '0',
        total_fees: '0',
        status: 'completed',
        payment_method: paymentMethod,
        payment_reference: paymentReference,
        created_at: new Date(),
        updated_at: new Date()
      });
      
      logger.info(`Successfully processed fiat deposit: ${amount} ${currency}`);
      
      return {
        success: true,
        newBalance: newBalance,
        currency: currency,
        amount: amount
      };
      
    } catch (error) {
      logger.error(`Fiat deposit failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Buy crypto with fiat
   */
  async buyCryptoWithFiat(userId, fromCurrency, toCurrency, amount) {
    try {
      logger.info(`Buying ${toCurrency} with ${amount} ${fromCurrency}`);
      
      // Convert fiat to crypto
      const conversion = await this.convertCurrency(fromCurrency, toCurrency, amount);
      
      // Check fiat balance
      const fiatWallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: fromCurrency, wallet_type: 'fiat' })
        .first();
      
      if (!fiatWallet || parseFloat(fiatWallet.balance) < amount) {
        throw new Error(`Insufficient ${fromCurrency} balance`);
      }
      
      // Deduct from fiat wallet
      const fiatBalance = parseFloat(fiatWallet.balance);
      const newFiatBalance = fiatBalance - amount;
      
      await knex('wallets')
        .where({ id: fiatWallet.id })
        .update({
          balance: newFiatBalance.toString(),
          updated_at: new Date()
        });
      
      // Add to crypto wallet
      const cryptoWallet = await knex('wallets')
        .where({ user_id: userId, crypto_type: toCurrency, wallet_type: 'crypto' })
        .first();
      
      if (!cryptoWallet) {
        throw new Error(`Crypto wallet not found for ${toCurrency}`);
      }
      
      const cryptoBalance = parseFloat(cryptoWallet.balance);
      const newCryptoBalance = cryptoBalance + conversion.toAmount;
      
      await knex('wallets')
        .where({ id: cryptoWallet.id })
        .update({
          balance: newCryptoBalance.toString(),
          updated_at: new Date()
        });
      
      // Create transaction record
      await knex('crypto_transactions').insert({
        user_id: userId,
        wallet_id: cryptoWallet.id,
        type: 'buy',
        amount: conversion.toAmount.toString(),
        currency: toCurrency,
        recipient_address: null,
        network_fee: '0',
        service_fee: '0',
        total_fees: '0',
        status: 'completed',
        conversion_rate: conversion.rate.toString(),
        created_at: new Date(),
        updated_at: new Date()
      });
      
      logger.info(`Successfully bought ${conversion.toAmount} ${toCurrency}`);
      
      return {
        success: true,
        fromCurrency,
        toCurrency,
        fromAmount: amount,
        toAmount: conversion.toAmount,
        rate: conversion.rate
      };
      
    } catch (error) {
      logger.error(`Buy crypto failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Verify payment with payment gateway
   */
  async verifyPaymentWithGateway(paymentReference) {
    try {
      // This would integrate with Paystack or other payment gateway
      // For now, return true (payment verified)
      logger.info(`Verifying payment: ${paymentReference}`);
      
      // TODO: Implement actual payment gateway verification
      // const response = await paystack.verifyPayment(paymentReference);
      // return response.status === 'success';
      
      return true; // Placeholder
      
    } catch (error) {
      logger.error(`Payment verification failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Get supported fiat currencies
   */
  getSupportedFiat() {
    return Object.keys(this.supportedFiat).map(symbol => ({
      symbol,
      name: this.supportedFiat[symbol].name,
      decimals: this.supportedFiat[symbol].decimals,
      displayName: this.supportedFiat[symbol].displayName,
      icon: this.supportedFiat[symbol].icon,
      color: this.supportedFiat[symbol].color,
      country: this.supportedFiat[symbol].country
    }));
  }

  /**
   * Get all supported assets (crypto + fiat)
   */
  getAllSupportedAssets() {
    return {
      crypto: this.getSupportedCryptos(),
      fiat: this.getSupportedFiat(),
      total: Object.keys(this.supportedAssets).length
    };
  }
}

module.exports = WalletService;
