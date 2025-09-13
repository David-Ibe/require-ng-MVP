const { db } = require('../config/database');
const logger = require('../utils/logger');

// Set test environment
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.MASTER_ENCRYPTION_KEY = 'test-master-encryption-key-32-chars';

// Mock external services
jest.mock('../services/blockchain', () => ({
  generateWallet: jest.fn(),
  getBalance: jest.fn(),
  validateAddress: jest.fn(),
  sendTransaction: jest.fn()
}));

jest.mock('../services/exchange-rates', () => ({
  getLiveRates: jest.fn(),
  convertToUSD: jest.fn(),
  convertToNGN: jest.fn(),
  getCryptoIdMapping: jest.fn()
}));

// Global test utilities
global.testUtils = {
  // Create test user
  createTestUser: async (userData = {}) => {
    const defaultUser = {
      id: 'test-user-' + Date.now(),
      email: `test${Date.now()}@example.com`,
      password_hash: 'hashed-password',
      first_name: 'Test',
      last_name: 'User',
      phone: '+1234567890',
      kyc_status: 'verified',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    };
    
    const user = { ...defaultUser, ...userData };
    await db('users').insert(user);
    return user;
  },
  
  // Create test wallet
  createTestWallet: async (walletData = {}) => {
    const defaultWallet = {
      id: 'test-wallet-' + Date.now(),
      user_id: 'test-user-123',
      crypto_type: 'BTC',
      address: 'test-address-' + Date.now(),
      encrypted_seed_phrase: JSON.stringify({ encrypted: 'test-seed' }),
      network: 'bitcoin',
      balance: '0',
      wallet_type: 'crypto',
      currency: 'BTC',
      status: 'active',
      is_permanent: true,
      created_at: new Date(),
      updated_at: new Date()
    };
    
    const wallet = { ...defaultWallet, ...walletData };
    await db('wallets').insert(wallet);
    return wallet;
  },
  
  // Create test transaction
  createTestTransaction: async (transactionData = {}) => {
    const defaultTransaction = {
      id: 'test-transaction-' + Date.now(),
      user_id: 'test-user-123',
      wallet_id: 'test-wallet-123',
      type: 'send',
      amount: '1.0',
      currency: 'BTC',
      recipient_address: 'test-recipient-address',
      network_fee: '0.001',
      service_fee: '0.0005',
      total_fees: '0.0015',
      status: 'completed',
      transaction_hash: 'test-hash-' + Date.now(),
      created_at: new Date(),
      updated_at: new Date()
    };
    
    const transaction = { ...defaultTransaction, ...transactionData };
    await db('crypto_transactions').insert(transaction);
    return transaction;
  },
  
  // Clean up test data
  cleanup: async () => {
    await db('crypto_transactions').del();
    await db('wallets').del();
    await db('users').del();
  },
  
  // Generate test JWT token
  generateTestToken: (userId = 'test-user-123') => {
    const jwt = require('jsonwebtoken');
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  },
  
  // Mock blockchain responses
  mockBlockchain: {
    generateWallet: (cryptoType) => ({
      address: `test-${cryptoType}-address-${Date.now()}`,
      privateKey: `test-${cryptoType}-private-key`,
      mnemonic: 'test mnemonic phrase for wallet generation'
    }),
    
    getBalance: (address, cryptoType) => '1.5',
    
    validateAddress: (address, cryptoType) => true,
    
    sendTransaction: (transaction) => ({
      hash: `test-tx-hash-${Date.now()}`,
      status: 'pending'
    })
  },
  
  // Mock exchange rate responses
  mockExchangeRates: {
    getLiveRates: () => ({
      BTC: 45000,
      ETH: 3000,
      USDT: 1,
      NGN: 1500
    }),
    
    convertToUSD: (cryptoId, amount) => parseFloat(amount) * 45000,
    
    convertToNGN: (cryptoId, amount) => parseFloat(amount) * 45000 * 1500,
    
    getCryptoIdMapping: () => ({
      'BTC': 'bitcoin',
      'ETH': 'ethereum',
      'USDT': 'tether'
    })
  }
};

// Setup and teardown
beforeAll(async () => {
  try {
    // Run migrations
    await db.migrate.latest();
    logger.info('Test database migrations completed');
  } catch (error) {
    logger.error('Test database setup failed:', error);
    throw error;
  }
});

afterAll(async () => {
  try {
    // Clean up test data
    await global.testUtils.cleanup();
    
    // Close database connection
    await db.destroy();
    logger.info('Test database cleanup completed');
  } catch (error) {
    logger.error('Test database cleanup failed:', error);
  }
});

beforeEach(async () => {
  // Clean up before each test
  await global.testUtils.cleanup();
});

afterEach(() => {
  // Clear all mocks
  jest.clearAllMocks();
});

// Global error handler for unhandled promises
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Global error handler for uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});
