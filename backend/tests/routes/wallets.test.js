const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');
const { db } = require('../../config/database');
const walletRoutes = require('../../routes/wallets');

// Create test app
const app = express();
app.use(express.json());
app.use('/api/wallets', walletRoutes);

describe('Wallet Routes', () => {
  let testUser;
  let authToken;
  
  beforeEach(async () => {
    // Create test user
    testUser = await global.testUtils.createTestUser();
    
    // Generate auth token
    authToken = global.testUtils.generateTestToken(testUser.id);
  });
  
  afterEach(async () => {
    // Clean up test data
    await global.testUtils.cleanup();
  });
  
  describe('GET /api/wallets', () => {
    it('should get user wallets with authentication', async () => {
      // Create test wallets
      await global.testUtils.createTestWallet({ user_id: testUser.id, crypto_type: 'BTC' });
      await global.testUtils.createTestWallet({ user_id: testUser.id, crypto_type: 'ETH' });
      
      const response = await request(app)
        .get('/api/wallets')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data).toHaveLength(2);
      
      // Check wallet structure
      const wallet = response.body.data[0];
      expect(wallet).toHaveProperty('id');
      expect(wallet).toHaveProperty('cryptoType');
      expect(wallet).toHaveProperty('address');
      expect(wallet).toHaveProperty('balance');
      expect(wallet).toHaveProperty('network');
    });
    
    it('should return empty array for user with no wallets', async () => {
      const response = await request(app)
        .get('/api/wallets')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data).toHaveLength(0);
    });
    
    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/wallets')
        .expect(401);
      
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('token');
    });
    
    it('should require verification', async () => {
      // Create unverified user
      const unverifiedUser = await global.testUtils.createTestUser({ kyc_status: 'pending' });
      const unverifiedToken = global.testUtils.generateTestToken(unverifiedUser.id);
      
      const response = await request(app)
        .get('/api/wallets')
        .set('Authorization', `Bearer ${unverifiedToken}`)
        .expect(403);
      
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('verification');
    });
  });
  
  describe('POST /api/wallets/create', () => {
    it('should create new wallet with valid data', async () => {
      const walletData = {
        cryptoType: 'BTC'
      };
      
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(walletData)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('cryptoType', 'BTC');
      expect(response.body.data).toHaveProperty('address');
      expect(response.body.data).toHaveProperty('network');
      expect(response.body.data).toHaveProperty('balance', '0');
    });
    
    it('should reject duplicate wallet creation', async () => {
      // Create existing wallet
      await global.testUtils.createTestWallet({ 
        user_id: testUser.id, 
        crypto_type: 'BTC' 
      });
      
      const walletData = {
        cryptoType: 'BTC'
      };
      
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(walletData)
        .expect(409);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('already exists');
    });
    
    it('should reject invalid crypto type', async () => {
      const walletData = {
        cryptoType: 'INVALID'
      };
      
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(walletData)
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Invalid currency code');
    });
    
    it('should require crypto type', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Missing required fields');
    });
    
    it('should require authentication', async () => {
      const walletData = {
        cryptoType: 'BTC'
      };
      
      const response = await request(app)
        .post('/api/wallets/create')
        .send(walletData)
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('GET /api/wallets/balance/:cryptoType', () => {
    beforeEach(async () => {
      // Create test wallet
      await global.testUtils.createTestWallet({ 
        user_id: testUser.id, 
        crypto_type: 'BTC',
        balance: '1.5'
      });
    });
    
    it('should get wallet balance with conversions', async () => {
      const response = await request(app)
        .get('/api/wallets/balance/BTC')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('cryptoType', 'BTC');
      expect(response.body.data).toHaveProperty('balance', '1.5');
      expect(response.body.data).toHaveProperty('usdValue');
      expect(response.body.data).toHaveProperty('ngnValue');
    });
    
    it('should return 404 for non-existent wallet', async () => {
      const response = await request(app)
        .get('/api/wallets/balance/ETH')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('not found');
    });
    
    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/wallets/balance/BTC')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('POST /api/wallets/send', () => {
    beforeEach(async () => {
      // Create test wallet with balance
      await global.testUtils.createTestWallet({ 
        user_id: testUser.id, 
        crypto_type: 'BTC',
        balance: '2.0'
      });
    });
    
    it('should send cryptocurrency with valid data', async () => {
      const transactionData = {
        amount: '0.5',
        currency: 'BTC',
        recipientAddress: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa'
      };
      
      // Mock blockchain service
      const blockchain = require('../../services/blockchain');
      blockchain.sendTransaction = jest.fn().mockResolvedValue({
        hash: 'test-tx-hash',
        status: 'pending'
      });
      
      const response = await request(app)
        .post('/api/wallets/send')
        .set('Authorization', `Bearer ${authToken}`)
        .send(transactionData)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('transactionId');
      expect(response.body.data).toHaveProperty('amount', '0.5');
      expect(response.body.data).toHaveProperty('currency', 'BTC');
      expect(response.body.data).toHaveProperty('recipientAddress');
    });
    
    it('should reject invalid recipient address', async () => {
      const transactionData = {
        amount: '0.5',
        currency: 'BTC',
        recipientAddress: 'invalid-address'
      };
      
      const response = await request(app)
        .post('/api/wallets/send')
        .set('Authorization', `Bearer ${authToken}`)
        .send(transactionData)
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Invalid recipient address');
    });
    
    it('should reject insufficient funds', async () => {
      const transactionData = {
        amount: '5.0', // More than available balance
        currency: 'BTC',
        recipientAddress: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa'
      };
      
      const response = await request(app)
        .post('/api/wallets/send')
        .set('Authorization', `Bearer ${authToken}`)
        .send(transactionData)
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Insufficient funds');
    });
    
    it('should require all required fields', async () => {
      const transactionData = {
        amount: '0.5'
        // Missing currency and recipientAddress
      };
      
      const response = await request(app)
        .post('/api/wallets/send')
        .set('Authorization', `Bearer ${authToken}`)
        .send(transactionData)
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Missing required fields');
    });
    
    it('should require authentication', async () => {
      const transactionData = {
        amount: '0.5',
        currency: 'BTC',
        recipientAddress: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa'
      };
      
      const response = await request(app)
        .post('/api/wallets/send')
        .send(transactionData)
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('GET /api/wallets/transactions', () => {
    beforeEach(async () => {
      // Create test wallet
      const wallet = await global.testUtils.createTestWallet({ 
        user_id: testUser.id, 
        crypto_type: 'BTC'
      });
      
      // Create test transactions
      await global.testUtils.createTestTransaction({
        user_id: testUser.id,
        wallet_id: wallet.id,
        type: 'send',
        amount: '0.5',
        currency: 'BTC'
      });
      
      await global.testUtils.createTestTransaction({
        user_id: testUser.id,
        wallet_id: wallet.id,
        type: 'receive',
        amount: '1.0',
        currency: 'BTC'
      });
    });
    
    it('should get user transactions', async () => {
      const response = await request(app)
        .get('/api/wallets/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data).toHaveLength(2);
      
      // Check transaction structure
      const transaction = response.body.data[0];
      expect(transaction).toHaveProperty('id');
      expect(transaction).toHaveProperty('type');
      expect(transaction).toHaveProperty('amount');
      expect(transaction).toHaveProperty('currency');
      expect(transaction).toHaveProperty('status');
    });
    
    it('should filter transactions by currency', async () => {
      const response = await request(app)
        .get('/api/wallets/transactions?currency=BTC')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data).toHaveLength(2);
      
      // All transactions should be BTC
      response.body.data.forEach(transaction => {
        expect(transaction.currency).toBe('BTC');
      });
    });
    
    it('should filter transactions by type', async () => {
      const response = await request(app)
        .get('/api/wallets/transactions?type=send')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].type).toBe('send');
    });
    
    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/wallets/transactions')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('GET /api/wallets/transactions/:transactionId', () => {
    let testTransaction;
    
    beforeEach(async () => {
      // Create test wallet
      const wallet = await global.testUtils.createTestWallet({ 
        user_id: testUser.id, 
        crypto_type: 'BTC'
      });
      
      // Create test transaction
      testTransaction = await global.testUtils.createTestTransaction({
        user_id: testUser.id,
        wallet_id: wallet.id,
        type: 'send',
        amount: '0.5',
        currency: 'BTC'
      });
    });
    
    it('should get transaction details', async () => {
      const response = await request(app)
        .get(`/api/wallets/transactions/${testTransaction.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', testTransaction.id);
      expect(response.body.data).toHaveProperty('type', 'send');
      expect(response.body.data).toHaveProperty('amount', '0.5');
      expect(response.body.data).toHaveProperty('currency', 'BTC');
    });
    
    it('should return 404 for non-existent transaction', async () => {
      const response = await request(app)
        .get('/api/wallets/transactions/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('not found');
    });
    
    it('should require authentication', async () => {
      const response = await request(app)
        .get(`/api/wallets/transactions/${testTransaction.id}`)
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('Error Handling', () => {
    it('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect(400);
      
      expect(response.body.success).toBe(false);
    });
    
    it('should handle invalid JWT token', async () => {
      const response = await request(app)
        .get('/api/wallets')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });
    
    it('should handle expired JWT token', async () => {
      const expiredToken = jwt.sign(
        { id: testUser.id }, 
        process.env.JWT_SECRET, 
        { expiresIn: '-1h' }
      );
      
      const response = await request(app)
        .get('/api/wallets')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });
  });
});
