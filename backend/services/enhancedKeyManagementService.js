const crypto = require('crypto');
const { ethers } = require('ethers');
const bitcoin = require('bitcoinjs-lib');
const bip39 = require('bip39');
const HDKey = require('hdkey');
const { Keypair, PublicKey } = require('@solana/web3.js');
const TronWeb = require('tronweb');
const { StellarSdk } = require('stellar-sdk');
const ripple = require('ripple-lib');
const SecureLoggingService = require('./secureLoggingService');

/**
 * Enhanced Key Management Service
 * Implements secure key management following the comprehensive crypto wallet requirements:
 * - Generates wallets using BIP39 seed phrases
 * - Encrypts seed phrases for secure storage
 * - Derives private keys on-demand (never stored)
 * - Supports multiple blockchain networks
 * - Implements proper security measures
 */
class EnhancedKeyManagementService {
  constructor() {
    this.encryptionSecret = process.env.ENCRYPTION_SECRET || process.env.MASTER_ENCRYPTION_KEY;
    this.secureLogger = new SecureLoggingService();
    
    if (!this.encryptionSecret || this.encryptionSecret.length < 32) {
      throw new Error('ENCRYPTION_SECRET must be at least 32 characters long');
    }
    
    // Supported cryptocurrencies and their configurations
    this.supportedCryptos = {
      // EVM-compatible chains
      'ETH': { network: 'ethereum', coinType: 60, decimals: 18 },
      'BNB': { network: 'bsc', coinType: 714, decimals: 18 },
      'MATIC': { network: 'polygon', coinType: 966, decimals: 18 },
      'AVAX': { network: 'avalanche', coinType: 9000, decimals: 18 },
      
      // Bitcoin and forks
      'BTC': { network: 'bitcoin', coinType: 0, decimals: 8 },
      'LTC': { network: 'litecoin', coinType: 2, decimals: 8 },
      'BCH': { network: 'bitcoin_cash', coinType: 145, decimals: 8 },
      
      // Other major cryptocurrencies
      'SOL': { network: 'solana', coinType: 501, decimals: 9 },
      'ADA': { network: 'cardano', coinType: 1815, decimals: 6 },
      'DOT': { network: 'polkadot', coinType: 354, decimals: 10 },
      'XRP': { network: 'ripple', coinType: 144, decimals: 6 },
      'TRX': { network: 'tron', coinType: 195, decimals: 6 },
      'XLM': { network: 'stellar', coinType: 148, decimals: 7 },
      
      // ERC-20 tokens
      'USDT': { network: 'ethereum', coinType: 60, decimals: 6, isToken: true },
      'USDC': { network: 'ethereum', coinType: 60, decimals: 6, isToken: true },
      'LINK': { network: 'ethereum', coinType: 60, decimals: 18, isToken: true },
      'UNI': { network: 'ethereum', coinType: 60, decimals: 18, isToken: true },
      'AAVE': { network: 'ethereum', coinType: 60, decimals: 18, isToken: true }
    };
  }

  /**
   * Generate a new wallet with encrypted seed phrase
   * Returns wallet data with encrypted seed phrase for database storage
   */
  async generateWallet(cryptoType, userId) {
    try {
      this.secureLogger.wallet('WALLET_GENERATION_START', userId, { cryptoType });
      
      const cryptoConfig = this.supportedCryptos[cryptoType.toUpperCase()];
      if (!cryptoConfig) {
        throw new Error(`Unsupported cryptocurrency: ${cryptoType}`);
      }

      // Generate BIP39 mnemonic (24 words for maximum security)
      const mnemonic = bip39.generateMnemonic(256);
      
      // Validate mnemonic
      if (!bip39.validateMnemonic(mnemonic)) {
        throw new Error('Generated mnemonic is invalid');
      }

      // Encrypt the seed phrase
      const encryptedSeed = this.encryptSeedPhrase(mnemonic, userId);
      
      // Generate wallet address from mnemonic
      const walletData = await this.generateAddressFromMnemonic(mnemonic, cryptoType);
      
      this.secureLogger.wallet('WALLET_GENERATION_SUCCESS', userId, {
        cryptoType,
        address: walletData.address.substring(0, 8) + '...'
      });

      return {
        userId,
        cryptoType: cryptoType.toUpperCase(),
        address: walletData.address,
        encryptedSeedPhrase: encryptedSeed,
        network: cryptoConfig.network,
        derivationPath: walletData.derivationPath,
        publicKey: walletData.publicKey,
        createdAt: new Date(),
        isPermanent: true
      };

    } catch (error) {
      this.secureLogger.error(`Error generating wallet for ${cryptoType}:`, {
        cryptoType,
        userId: this.secureLogger.hashUserId(userId),
        error: error.message
      });
      throw new Error(`Failed to generate ${cryptoType} wallet: ${error.message}`);
    }
  }

  /**
   * Generate wallet address from mnemonic for specific cryptocurrency
   */
  async generateAddressFromMnemonic(mnemonic, cryptoType) {
    const cryptoConfig = this.supportedCryptos[cryptoType.toUpperCase()];
    const derivationPath = `m/44'/${cryptoConfig.coinType}'/0'/0/0`;

    try {
      switch (cryptoConfig.network) {
        case 'ethereum':
        case 'bsc':
        case 'polygon':
        case 'avalanche':
          return this.generateEVMAddress(mnemonic, derivationPath, cryptoType);
        
        case 'bitcoin':
        case 'litecoin':
        case 'bitcoin_cash':
          return this.generateBitcoinAddress(mnemonic, derivationPath, cryptoConfig.network);
        
        case 'solana':
          return this.generateSolanaAddress(mnemonic, derivationPath);
        
        case 'tron':
          return this.generateTronAddress(mnemonic, derivationPath);
        
        case 'stellar':
          return this.generateStellarAddress(mnemonic, derivationPath);
        
        case 'ripple':
          return this.generateRippleAddress(mnemonic, derivationPath);
        
        default:
          throw new Error(`Address generation not implemented for ${cryptoConfig.network}`);
      }
    } catch (error) {
      throw new Error(`Failed to generate address for ${cryptoType}: ${error.message}`);
    }
  }

  /**
   * Generate EVM-compatible address (Ethereum, BSC, Polygon, etc.)
   */
  generateEVMAddress(mnemonic, derivationPath, cryptoType) {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const hdkey = HDKey.fromMasterSeed(seed);
    const wallet = hdkey.derive(derivationPath);
    
    const ethWallet = new ethers.Wallet(wallet.privateKey);
    
    return {
      address: ethWallet.address,
      publicKey: ethWallet.publicKey,
      derivationPath
    };
  }

  /**
   * Generate Bitcoin address
   */
  generateBitcoinAddress(mnemonic, derivationPath, network) {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const hdkey = HDKey.fromMasterSeed(seed);
    const wallet = hdkey.derive(derivationPath);
    
    const networkConfig = network === 'mainnet' ? bitcoin.networks.bitcoin : bitcoin.networks.testnet;
    const { address } = bitcoin.payments.p2wpkh({
      pubkey: wallet.publicKey,
      network: networkConfig
    });
    
    return {
      address,
      publicKey: wallet.publicKey.toString('hex'),
      derivationPath
    };
  }

  /**
   * Generate Solana address
   */
  generateSolanaAddress(mnemonic, derivationPath) {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const keypair = Keypair.fromSeed(seed.slice(0, 32));
    
    return {
      address: keypair.publicKey.toString(),
      publicKey: keypair.publicKey.toString(),
      derivationPath
    };
  }

  /**
   * Generate Tron address
   */
  generateTronAddress(mnemonic, derivationPath) {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const hdkey = HDKey.fromMasterSeed(seed);
    const wallet = hdkey.derive(derivationPath);
    
    const tronWeb = new TronWeb({
      fullHost: 'https://api.trongrid.io'
    });
    
    const address = tronWeb.address.fromPrivateKey(wallet.privateKey.toString('hex'));
    
    return {
      address,
      publicKey: wallet.publicKey.toString('hex'),
      derivationPath
    };
  }

  /**
   * Generate Stellar address
   */
  generateStellarAddress(mnemonic, derivationPath) {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const keypair = StellarSdk.Keypair.fromRawEd25519Seed(seed.slice(0, 32));
    
    return {
      address: keypair.publicKey(),
      publicKey: keypair.publicKey(),
      derivationPath
    };
  }

  /**
   * Generate Ripple address
   */
  generateRippleAddress(mnemonic, derivationPath) {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const hdkey = HDKey.fromMasterSeed(seed);
    const wallet = hdkey.derive(derivationPath);
    
    // Ripple uses different key derivation
    const rippleKeypair = ripple.Wallet.generate();
    
    return {
      address: rippleKeypair.address,
      publicKey: rippleKeypair.publicKey,
      derivationPath
    };
  }

  /**
   * Encrypt seed phrase using AES-256-GCM
   */
  encryptSeedPhrase(seedPhrase, userId) {
    try {
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipher('aes-256-gcm', this.encryptionSecret + userId);
      
      let encrypted = cipher.update(seedPhrase, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag();
      
      return JSON.stringify({
        encrypted,
        iv: iv.toString('hex'),
        authTag: authTag.toString('hex'),
        algorithm: 'aes-256-gcm'
      });
    } catch (error) {
      this.secureLogger.error('Error encrypting seed phrase:', { error: error.message });
      throw new Error('Failed to encrypt seed phrase');
    }
  }

  /**
   * Decrypt seed phrase
   */
  decryptSeedPhrase(encryptedData, userId) {
    try {
      const data = JSON.parse(encryptedData);
      const decipher = crypto.createDecipher('aes-256-gcm', this.encryptionSecret + userId);
      
      decipher.setAuthTag(Buffer.from(data.authTag, 'hex'));
      
      let decrypted = decipher.update(data.encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      this.secureLogger.error('Error decrypting seed phrase:', { error: error.message });
      throw new Error('Failed to decrypt seed phrase');
    }
  }

  /**
   * Derive private key from encrypted seed phrase (for transaction signing)
   * This method is called only when needed for signing transactions
   */
  async derivePrivateKey(encryptedSeedPhrase, userId, cryptoType, derivationPath) {
    try {
      // Decrypt seed phrase
      const mnemonic = this.decryptSeedPhrase(encryptedSeedPhrase, userId);
      
      // Generate private key from mnemonic
      const seed = bip39.mnemonicToSeedSync(mnemonic);
      const hdkey = HDKey.fromMasterSeed(seed);
      const wallet = hdkey.derive(derivationPath);
      
      return wallet.privateKey.toString('hex');
    } catch (error) {
      this.secureLogger.error('Error deriving private key:', { error: error.message });
      throw new Error('Failed to derive private key');
    }
  }

  /**
   * Validate wallet address for specific cryptocurrency
   */
  validateAddress(address, cryptoType) {
    const cryptoConfig = this.supportedCryptos[cryptoType.toUpperCase()];
    if (!cryptoConfig) return false;

    try {
      switch (cryptoConfig.network) {
        case 'ethereum':
        case 'bsc':
        case 'polygon':
        case 'avalanche':
          return ethers.isAddress(address);
        
        case 'bitcoin':
          return this.isValidBitcoinAddress(address);
        
        case 'solana':
          try {
            new PublicKey(address);
            return true;
          } catch {
            return false;
          }
        
        case 'tron':
          return TronWeb.isAddress(address);
        
        default:
          return false;
      }
    } catch (error) {
      return false;
    }
  }

  /**
   * Validate Bitcoin address
   */
  isValidBitcoinAddress(address) {
    try {
      bitcoin.address.toOutputScript(address, bitcoin.networks.bitcoin);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get supported cryptocurrencies
   */
  getSupportedCryptos() {
    return Object.keys(this.supportedCryptos).map(symbol => ({
      symbol,
      ...this.supportedCryptos[symbol]
    }));
  }

  /**
   * Get crypto configuration
   */
  getCryptoConfig(cryptoType) {
    return this.supportedCryptos[cryptoType.toUpperCase()];
  }
}

module.exports = EnhancedKeyManagementService;
