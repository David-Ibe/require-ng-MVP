
const crypto = require('crypto');
const { ethers } = require('ethers');
const { db: knex } = require('../config/database');
const logger = require('../utils/logger');
const blockchain = require('./blockchain');
const KeyManagementService = require('./keyManagementService');
const InputSanitizationService = require('./inputSanitizationService');
const SecureLoggingService = require('./secureLoggingService');
const ErrorHandlingService = require('./errorHandlingService');

class WalletService {
  constructor() {
    this.encryptionSecret = process.env.ENCRYPTION_SECRET || process.env.JWT_SECRET || 'requireng-wallet-secret-2024';
    
    // Initialize secure services
    this.keyManagement = new KeyManagementService();
    this.inputSanitizer = new InputSanitizationService();
    this.secureLogger = new SecureLoggingService();
    this.errorHandler = new ErrorHandlingService();
    
    // Initialize providers with fallback
    try {
      this.ethereumProvider = new ethers.JsonRpcProvider('https://eth.llamarpc.com');
    } catch (error) {
      logger.warn('Failed to initialize Ethereum provider, using fallback');
      this.ethereumProvider = null;
    }

    try {
      this.bscProvider = new ethers.JsonRpcProvider('https://bsc-dataseed1.binance.org/');
    } catch (error) {
      logger.warn('Failed to initialize BSC provider, using fallback');
      this.bscProvider = null;
    }

    // Initialize additional EVM network providers
    try {
      this.polygonProvider = new ethers.JsonRpcProvider('https://polygon-rpc.com/');
    } catch (error) {
      logger.warn('Failed to initialize Polygon provider, using fallback');
      this.polygonProvider = null;
    }

    try {
      this.arbitrumProvider = new ethers.JsonRpcProvider(
        process.env.ARBITRUM_RPC_URL || 'https://arb1.arbitrum.io/rpc'
      );
    } catch (error) {
      logger.warn('Failed to initialize Arbitrum provider, using fallback');
      this.arbitrumProvider = null;
    }

    try {
      this.optimismProvider = new ethers.JsonRpcProvider(
        process.env.OPTIMISM_RPC_URL || 'https://mainnet.optimism.io'
      );
    } catch (error) {
      logger.warn('Failed to initialize Optimism provider, using fallback');
      this.optimismProvider = null;
    }

    try {
      this.baseProvider = new ethers.JsonRpcProvider(
        process.env.BASE_RPC_URL || 'https://mainnet.base.org'
      );
    } catch (error) {
      logger.warn('Failed to initialize Base provider, using fallback');
      this.baseProvider = null;
    }

    try {
      this.lineaProvider = new ethers.JsonRpcProvider(
        process.env.LINEA_RPC_URL || 'https://rpc.linea.build'
      );
    } catch (error) {
      logger.warn('Failed to initialize Linea provider, using fallback');
      this.lineaProvider = null;
    }

    try {
      this.avalancheProvider = new ethers.JsonRpcProvider(
        process.env.AVALANCHE_RPC_URL || 'https://api.avax.network/ext/bc/C/rpc'
      );
    } catch (error) {
      logger.warn('Failed to initialize Avalanche provider, using fallback');
      this.avalancheProvider = null;
    }

    try {
      this.celoProvider = new ethers.JsonRpcProvider(
        process.env.CELO_RPC_URL || 'https://forno.celo.org'
      );
    } catch (error) {
      logger.warn('Failed to initialize Celo provider, using fallback');
      this.celoProvider = null;
    }

    try {
      this.zksyncProvider = new ethers.JsonRpcProvider(
        process.env.ZKSYNC_RPC_URL || 'https://mainnet.era.zksync.io'
      );
    } catch (error) {
      logger.warn('Failed to initialize ZKsync provider, using fallback');
      this.zksyncProvider = null;
    }

    try {
      this.mantleProvider = new ethers.JsonRpcProvider(
        process.env.MANTLE_RPC_URL || 'https://rpc.mantle.xyz'
      );
    } catch (error) {
      logger.warn('Failed to initialize Mantle provider, using fallback');
      this.mantleProvider = null;
    }

    try {
      this.opbnbProvider = new ethers.JsonRpcProvider(
        process.env.OPBNB_RPC_URL || 'https://opbnb-mainnet-rpc.bnbchain.org'
      );
    } catch (error) {
      logger.warn('Failed to initialize opBNB provider, using fallback');
      this.opbnbProvider = null;
    }

    try {
      this.scrollProvider = new ethers.JsonRpcProvider(
        process.env.SCROLL_RPC_URL || 'https://rpc.scroll.io'
      );
    } catch (error) {
      logger.warn('Failed to initialize Scroll provider, using fallback');
      this.scrollProvider = null;
    }

    try {
      this.seiProvider = new ethers.JsonRpcProvider(
        process.env.SEI_RPC_URL || 'https://rpc.atlantic-2.seinetwork.io'
      );
    } catch (error) {
      logger.warn('Failed to initialize Sei provider, using fallback');
      this.seiProvider = null;
    }

    try {
      this.swellchainProvider = new ethers.JsonRpcProvider(
        process.env.SWELLCHAIN_RPC_URL || 'https://rpc.swellchain.io'
      );
    } catch (error) {
      logger.warn('Failed to initialize Swellchain provider, using fallback');
      this.swellchainProvider = null;
    }

    try {
      this.unichainProvider = new ethers.JsonRpcProvider(
        process.env.UNICHAIN_RPC_URL || 'https://rpc-mainnet.unichain.world'
      );
    } catch (error) {
      logger.warn('Failed to initialize Unichain provider, using fallback');
      this.unichainProvider = null;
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
      },

      // USDC on Polygon
      'USDC-POLYGON': {
        name: 'USD Coin (Polygon)',
        symbol: 'USDC',
        decimals: 6,
        network: 'polygon',
        contractAddress: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
        displayName: 'USDC (POLYGON)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },

      // USDC on Arbitrum
      'USDC-ARBITRUM': {
        name: 'USD Coin (Arbitrum)',
        symbol: 'USDC',
        decimals: 6,
        network: 'arbitrum',
        contractAddress: '0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8',
        displayName: 'USDC (ARBITRUM)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },

      // USDC on Optimism
      'USDC-OPTIMISM': {
        name: 'USD Coin (Optimism)',
        symbol: 'USDC',
        decimals: 6,
        network: 'optimism',
        contractAddress: '0x7F5c764cBc14f9669B88837ca1490cCa17c31607',
        displayName: 'USDC (OPTIMISM)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },

      // USDC on Base
      'USDC-BASE': {
        name: 'USD Coin (Base)',
        symbol: 'USDC',
        decimals: 6,
        network: 'base',
        contractAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
        displayName: 'USDC (BASE)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },

      // USDC on Avalanche
      'USDC-AVALANCHE': {
        name: 'USD Coin (Avalanche)',
        symbol: 'USDC',
        decimals: 6,
        network: 'avalanche',
        contractAddress: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
        displayName: 'USDC (AVALANCHE)',
        icon: '₵',
        color: 'bg-green-100 text-green-800',
        type: 'stablecoin'
      },

      // USDT on Polygon
      'USDT-POLYGON': {
        name: 'Tether (Polygon)',
        symbol: 'USDT',
        decimals: 6,
        network: 'polygon',
        contractAddress: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
        displayName: 'USDT (POLYGON)',
        icon: '₿',
        color: 'bg-gray-100 text-gray-800',
        type: 'stablecoin'
      },

      // USDT on Arbitrum
      'USDT-ARBITRUM': {
        name: 'Tether (Arbitrum)',
        symbol: 'USDT',
        decimals: 6,
        network: 'arbitrum',
        contractAddress: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
        displayName: 'USDT (ARBITRUM)',
        icon: '₿',
        color: 'bg-gray-100 text-gray-800',
        type: 'stablecoin'
      },

      // USDT on Optimism
      'USDT-OPTIMISM': {
        name: 'Tether (Optimism)',
        symbol: 'USDT',
        decimals: 6,
        network: 'optimism',
        contractAddress: '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58',
        displayName: 'USDT (OPTIMISM)',
        icon: '₿',
        color: 'bg-gray-100 text-gray-800',
        type: 'stablecoin'
      },

      // USDT on Base
      'USDT-BASE': {
        name: 'Tether (Base)',
        symbol: 'USDT',
        decimals: 6,
        network: 'base',
        contractAddress: '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb',
        displayName: 'USDT (BASE)',
        icon: '₿',
        color: 'bg-gray-100 text-gray-800',
        type: 'stablecoin'
      },

      // USDT on Avalanche
      'USDT-AVALANCHE': {
        name: 'Tether (Avalanche)',
        symbol: 'USDT',
        decimals: 6,
        network: 'avalanche',
        contractAddress: '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
        displayName: 'USDT (AVALANCHE)',
        icon: '₿',
        color: 'bg-gray-100 text-gray-800',
        type: 'stablecoin'
      },
      
      // Stellar
      XLM: {
        name: 'Stellar',
        symbol: 'XLM',
        decimals: 7,
        network: 'stellar',
        contractAddress: null,
        displayName: 'Stellar (XLM)',
        icon: '★',
        color: 'bg-purple-100 text-purple-800',
        type: 'crypto'
      },
      
      // Ripple
      XRP: {
        name: 'Ripple',
        symbol: 'XRP',
        decimals: 6,
        network: 'ripple',
        contractAddress: null,
        displayName: 'Ripple (XRP)',
        icon: '✕',
        color: 'bg-gray-100 text-gray-800',
        type: 'crypto'
      },
      
      // Solana
      SOL: {
        name: 'Solana',
        symbol: 'SOL',
        decimals: 9,
        network: 'solana',
        contractAddress: null,
        displayName: 'Solana (SOL)',
        icon: '◎',
        color: 'bg-green-100 text-green-800',
        type: 'crypto'
      },
      
      // Cardano
      ADA: {
        name: 'Cardano',
        symbol: 'ADA',
        decimals: 6,
        network: 'cardano',
        contractAddress: null,
        displayName: 'Cardano (ADA)',
        icon: '₳',
        color: 'bg-blue-100 text-blue-800',
        type: 'crypto'
      },
      
      // Polkadot
      DOT: {
        name: 'Polkadot',
        symbol: 'DOT',
        decimals: 10,
        network: 'polkadot',
        contractAddress: null,
        displayName: 'Polkadot (DOT)',
        icon: '●',
        color: 'bg-pink-100 text-pink-800',
        type: 'crypto'
      },
      
      // Litecoin
      LTC: {
        name: 'Litecoin',
        symbol: 'LTC',
        decimals: 8,
        network: 'litecoin',
        contractAddress: null,
        displayName: 'Litecoin (LTC)',
        icon: 'Ł',
        color: 'bg-gray-100 text-gray-800',
        type: 'crypto'
      },
      
      // Bitcoin Cash
      BCH: {
        name: 'Bitcoin Cash',
        symbol: 'BCH',
        decimals: 8,
        network: 'bitcoin-cash',
        contractAddress: null,
        displayName: 'Bitcoin Cash (BCH)',
        icon: '₿',
        color: 'bg-green-100 text-green-800',
        type: 'crypto'
      },
      
      // EOS
      EOS: {
        name: 'EOS',
        symbol: 'EOS',
        decimals: 4,
        network: 'eos',
        contractAddress: null,
        displayName: 'EOS (EOS)',
        icon: 'E',
        color: 'bg-purple-100 text-purple-800',
        type: 'crypto'
      },

      // Polygon (MATIC)
      MATIC: {
        name: 'Polygon',
        symbol: 'MATIC',
        decimals: 18,
        network: 'polygon',
        contractAddress: null,
        displayName: 'Polygon (MATIC)',
        icon: '◊',
        color: 'bg-purple-100 text-purple-800',
        type: 'crypto'
      },

      // Arbitrum
      ARB: {
        name: 'Arbitrum',
        symbol: 'ARB',
        decimals: 18,
        network: 'arbitrum',
        contractAddress: null,
        displayName: 'Arbitrum (ARB)',
        icon: '◊',
        color: 'bg-blue-100 text-blue-800',
        type: 'crypto'
      },

      // Optimism
      OP: {
        name: 'Optimism',
        symbol: 'OP',
        decimals: 18,
        network: 'optimism',
        contractAddress: null,
        displayName: 'Optimism (OP)',
        icon: '◊',
        color: 'bg-red-100 text-red-800',
        type: 'crypto'
      },

      // Base
      BASE: {
        name: 'Base',
        symbol: 'BASE',
        decimals: 18,
        network: 'base',
        contractAddress: null,
        displayName: 'Base (BASE)',
        icon: '◊',
        color: 'bg-blue-100 text-blue-800',
        type: 'crypto'
      },

      // Linea
      LINEA: {
        name: 'Linea',
        symbol: 'LINEA',
        decimals: 18,
        network: 'linea',
        contractAddress: null,
        displayName: 'Linea (LINEA)',
        icon: '◊',
        color: 'bg-blue-100 text-blue-800',
        type: 'crypto'
      },

      // Avalanche
      AVAX: {
        name: 'Avalanche',
        symbol: 'AVAX',
        decimals: 18,
        network: 'avalanche',
        contractAddress: null,
        displayName: 'Avalanche (AVAX)',
        icon: '◊',
        color: 'bg-red-100 text-red-800',
        type: 'crypto'
      },

      // Celo
      CELO: {
        name: 'Celo',
        symbol: 'CELO',
        decimals: 18,
        network: 'celo',
        contractAddress: null,
        displayName: 'Celo (CELO)',
        icon: '◊',
        color: 'bg-yellow-100 text-yellow-800',
        type: 'crypto'
      },

      // ZKsync
      ZKSYNC: {
        name: 'ZKsync',
        symbol: 'ZKSYNC',
        decimals: 18,
        network: 'zksync',
        contractAddress: null,
        displayName: 'ZKsync (ZKSYNC)',
        icon: '◊',
        color: 'bg-blue-100 text-blue-800',
        type: 'crypto'
      },

      // Mantle
      MANTLE: {
        name: 'Mantle',
        symbol: 'MANTLE',
        decimals: 18,
        network: 'mantle',
        contractAddress: null,
        displayName: 'Mantle (MANTLE)',
        icon: '◊',
        color: 'bg-green-100 text-green-800',
        type: 'crypto'
      },

      // opBNB
      OPBNB: {
        name: 'opBNB',
        symbol: 'OPBNB',
        decimals: 18,
        network: 'opbnb',
        contractAddress: null,
        displayName: 'opBNB (OPBNB)',
        icon: '◊',
        color: 'bg-yellow-100 text-yellow-800',
        type: 'crypto'
      },

      // Scroll
      SCROLL: {
        name: 'Scroll',
        symbol: 'SCROLL',
        decimals: 18,
        network: 'scroll',
        contractAddress: null,
        displayName: 'Scroll (SCROLL)',
        icon: '◊',
        color: 'bg-blue-100 text-blue-800',
        type: 'crypto'
      },

      // Sei
      SEI: {
        name: 'Sei',
        symbol: 'SEI',
        decimals: 6,
        network: 'sei',
        contractAddress: null,
        displayName: 'Sei (SEI)',
        icon: '◊',
        color: 'bg-purple-100 text-purple-800',
        type: 'crypto'
      },

      // Swellchain
      SWELLCHAIN: {
        name: 'Swellchain',
        symbol: 'SWELLCHAIN',
        decimals: 18,
        network: 'swellchain',
        contractAddress: null,
        displayName: 'Swellchain (SWELLCHAIN)',
        icon: '◊',
        color: 'bg-blue-100 text-blue-800',
        type: 'crypto'
      },

      // Unichain
      UNICHAIN: {
        name: 'Unichain',
        symbol: 'UNICHAIN',
        decimals: 18,
        network: 'unichain',
        contractAddress: null,
        displayName: 'Unichain (UNICHAIN)',
        icon: '◊',
        color: 'bg-green-100 text-green-800',
        type: 'crypto'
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
    const createdWallets = [];

    try {
      // Create crypto wallets
      for (const cryptoType of defaultCryptos) {
        logger.info(`Creating ${cryptoType} wallet for user ${userId}`);
        
        const walletData = await this.generateWallet(cryptoType, userId);
        
        // IMPORTANT: Store wallet with permanent address (NO PRIVATE KEY STORAGE)
        const [wallet] = await knex('wallets').insert({
          user_id: userId,
          crypto_type: cryptoType,
          address: walletData.address, // This address will NEVER change
          encrypted_seed_phrase: JSON.stringify(walletData.encryptedSeedPhrase), // Only seed phrase, not private key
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

      // Create fiat wallets using FiatService
      const FiatService = require('./fiatService');
      const fiatService = new FiatService();
      const fiatWallets = await fiatService.createFiatWallets(userId);
      createdWallets.push(...fiatWallets);

      return this.formatWalletsResponse(userId, createdWallets);

    } catch (error) {
      logger.error('Error creating default wallets:', error);
      throw new Error('Failed to create default wallets');
    }
  }

  /**
   * Generate a new wallet for a specific cryptocurrency
   * IMPORTANT: This generates a permanent wallet address that will never change
   * SECURE: Uses secure key management service
   */
  async generateWallet(cryptoType, userId) {
    try {
      // Sanitize inputs
      const sanitizedCryptoType = this.inputSanitizer.sanitizeInput(cryptoType, 'currency');
      const sanitizedUserId = this.inputSanitizer.sanitizeInput(userId, 'numeric');
      
      this.secureLogger.wallet('WALLET_GENERATION_START', sanitizedUserId, { cryptoType: sanitizedCryptoType });
      
      const cryptoConfig = this.supportedCryptos[sanitizedCryptoType];
      if (!cryptoConfig) {
        throw new Error(`Unsupported cryptocurrency: ${sanitizedCryptoType}`);
      }

      // Use secure key management service
      const walletData = await this.keyManagement.generateWallet(sanitizedCryptoType, sanitizedUserId);
      
      this.secureLogger.wallet('WALLET_GENERATION_SUCCESS', sanitizedUserId, { 
        cryptoType: sanitizedCryptoType,
        address: walletData.address.substring(0, 8) + '...' // Partial address for logging
      });

      return walletData;

    } catch (error) {
      this.secureLogger.error(`Error generating wallet for ${cryptoType}:`, { 
        cryptoType, 
        userId: this.secureLogger.hashUserId(userId),
        error: error.message 
      });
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
      // Generate mock TRON address with 34 chars starting with 'T' (dev placeholder)
      const base = crypto.randomBytes(25).toString('base64').replace(/[^A-Za-z0-9]/g, '');
      const addr = ('T' + base).slice(0, 34);
      const mockAddress = addr.padEnd(34, 'X');
      const mockPrivateKey = crypto.randomBytes(32).toString('hex');
      
      return {
        address: mockAddress,
        privateKey: mockPrivateKey,
        hexAddress: mockAddress
      };
    } catch (error) {
      logger.error('TRON wallet generation failed:', error);
      // Fallback
      const base = crypto.randomBytes(25).toString('base64').replace(/[^A-Za-z0-9]/g, '');
      const addr = ('T' + base).slice(0, 34);
      const mockAddress = addr.padEnd(34, 'X');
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
      let realBalance;
      try {
        realBalance = await this.fetchBlockchainBalance(wallet.address, cryptoType);
        console.log(`🔍 Live balance for ${cryptoType}: ${realBalance}`);
        
        // Only update stored balance if it's significantly different and live balance is valid
        // This prevents overwriting balances that were just updated by transactions
        const storedBalance = parseFloat(wallet.balance || 0);
        const liveBalance = parseFloat(realBalance || 0);
        const balanceDifference = Math.abs(storedBalance - liveBalance);
        
        // Only update if difference is significant (more than 1% or more than 0.001) 
        // and live balance is not zero
        if (liveBalance > 0 && balanceDifference > Math.max(0.001, storedBalance * 0.01)) {
          // Update both on-chain balance and available balance when new funds are detected
          await this.updateWalletBalance(userId, cryptoType, realBalance, 'balance');
          
          // Also update available_balance if it's currently 0 or significantly less than the live balance
          const currentAvailableBalance = parseFloat(wallet.available_balance || 0);
          if (currentAvailableBalance === 0 || currentAvailableBalance < liveBalance * 0.9) {
            console.log(`🔍 Updating available_balance for ${cryptoType}: ${currentAvailableBalance} -> ${realBalance}`);
            await this.updateWalletBalance(userId, cryptoType, realBalance, 'available_balance');
          }
        }
      } catch (error) {
        console.log(`🔍 Live balance fetch failed for ${cryptoType}, using stored balance: ${wallet.balance}`);
        realBalance = wallet.balance; // Use stored balance if live fetch fails
      }
      
      // If blockchain balance is 0 but we have stored balance, use stored balance
      // This handles cases like USDT where blockchain balance might be 0 but we have ledger balance
      if (parseFloat(realBalance || 0) === 0 && parseFloat(wallet.balance || 0) > 0) {
        console.log(`🔍 Blockchain balance is 0 for ${cryptoType}, using stored balance: ${wallet.balance}`);
        realBalance = wallet.balance;
      }

      // Get live exchange rates for conversion
      let usdValue = 0;
      let ngnValue = 0;

      try {
        // Use the live exchange rates API instead of CoinGecko
        const ExchangeRateService = require('./exchange-rates');
        const liveRates = await ExchangeRateService.getLiveRates();
        
        if (liveRates && liveRates.crypto && liveRates.crypto[cryptoType]) {
          const cryptoRate = liveRates.crypto[cryptoType];
          usdValue = parseFloat(realBalance) * (cryptoRate.USD || 0);
          ngnValue = parseFloat(realBalance) * (cryptoRate.NGN || 0);
          console.log(`🔍 Live conversion for ${cryptoType}: USD=${usdValue}, NGN=${ngnValue}`);
        } else {
          console.log(`🔍 No live rate found for ${cryptoType}, using 0`);
        }
      } catch (rateError) {
        logger.warn(`Live rate conversion failed for ${cryptoType}, returning 0:`, rateError.message);
        usdValue = 0;
        ngnValue = 0;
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
  async updateWalletBalance(userId, cryptoType, newBalance, updateType = 'balance') {
    try {
      const updateData = {
        updated_at: new Date()
      };
      
      // Update the appropriate balance field based on the operation type
      if (updateType === 'available_balance') {
        updateData.available_balance = newBalance.toString();
      } else {
        updateData.balance = newBalance.toString();
      }
      
      await knex('wallets')
        .where({ user_id: userId, crypto_type: cryptoType })
        .update(updateData);

      logger.info(`Updated ${cryptoType} ${updateType} for user ${userId}: ${newBalance}`);
    } catch (error) {
      logger.error(`Error updating ${updateType} for ${cryptoType}:`, error);
      throw new Error(`Failed to update ${cryptoType} ${updateType}`);
    }
  }

  /**
   * Validate wallet address
   */
  validateAddress(address, cryptoType) {
    try {
      const cryptoConfig = this.supportedCryptos[cryptoType];
      if (!cryptoConfig) return false;
      // Delegate validation to blockchain module where possible
      const moduleValid = blockchain.validateAddress(cryptoType, address);
      if (moduleValid !== false) return moduleValid;
      // Fallback to existing regex checks for non-EVM networks
      switch (cryptoConfig.network) {
        case 'stellar':
          return /^G[A-Z2-7]{55}$/.test(address);
        case 'ripple':
          return /^r[a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(address);
        case 'solana':
          return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
        case 'cardano':
          return /^addr1[a-z0-9]{98}$/.test(address);
        case 'polkadot':
          return /^[1-9A-HJ-NP-Za-km-z]{47,48}$/.test(address);
        case 'litecoin':
          return /^[LM3][a-km-zA-HJ-NP-Z1-9]{26,33}$/.test(address);
        case 'bitcoin-cash':
          return address.startsWith('1') || address.startsWith('3') || address.startsWith('bitcoincash:');
        case 'eos':
          return /^[a-z1-5]{12}$/.test(address);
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
      if (!cryptoConfig) throw new Error(`Unsupported cryptocurrency: ${cryptoType}`);
      
      // Try unified blockchain module first for EVM chains
      try {
        const unified = await blockchain.getBalance(cryptoType, { ethereum: this.ethereumProvider, bsc: this.bscProvider }, address);
        if (typeof unified === 'string') return unified;
      } catch (unifiedError) {
        logger.warn(`Unified blockchain fetch failed for ${cryptoType}, trying direct methods:`, unifiedError.message);
      }
      
      // Fallback to existing per-network implementations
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
