const request = require('supertest');
const app = require('../server'); // Assuming your server is in server.js
const knex = require('knex');
const config = require('../knexfile');

// Test database setup
const testDb = knex(config.test);

describe('Comprehensive Crypto Wallet API Tests', () => {
  let authToken;
  let testUserId;
  let testWallet;

  beforeAll(async () => {
    // Setup test database
    await testDb.migrate.latest();
    await testDb.seed.run();
  });

  afterAll(async () => {
    // Cleanup test database
    await testDb.destroy();
  });

  beforeEach(async () => {
    // Create test user and get auth token
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: 'testpassword123'
      });
    
    authToken = userResponse.body.token;
    testUserId = userResponse.body.user.id;
  });

  afterEach(async () => {
    // Cleanup test data
    await testDb('crypto_transactions').where('user_id', testUserId).del();
    await testDb('wallets').where('user_id', testUserId).del();
    await testDb('users').where('id', testUserId).del();
  });

  describe('Wallet Creation', () => {
    test('POST /api/wallets/create - Should create BTC wallet successfully', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'BTC' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.cryptoType).toBe('BTC');
      expect(response.body.data.address).toBeDefined();
      expect(response.body.data.network).toBe('bitcoin');
      expect(response.body.data.balance).toBe('0');

      testWallet = response.body.data;
    });

    test('POST /api/wallets/create - Should create ETH wallet successfully', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'ETH' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.cryptoType).toBe('ETH');
      expect(response.body.data.address).toMatch(/^0x[a-fA-F0-9]{40}$/);
      expect(response.body.data.network).toBe('ethereum');
    });

    test('POST /api/wallets/create - Should reject duplicate wallet creation', async () => {
      // Create first wallet
      await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'BTC' });

      // Try to create duplicate
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'BTC' });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });

    test('POST /api/wallets/create - Should reject unsupported cryptocurrency', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'INVALID' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unsupported cryptocurrency');
    });
  });

  describe('Balance Retrieval', () => {
    beforeEach(async () => {
      // Create test wallet
      const walletResponse = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'BTC' });
      
      testWallet = walletResponse.body.data;
    });

    test('GET /api/wallets/balance/:cryptoType - Should retrieve balance successfully', async () => {
      const response = await request(app)
        .get(`/api/wallets/balance/${testWallet.cryptoType}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.cryptoType).toBe(testWallet.cryptoType);
      expect(response.body.data.address).toBe(testWallet.address);
      expect(response.body.data.balance).toBeDefined();
      expect(response.body.data.lastUpdated).toBeDefined();
    });

    test('GET /api/wallets/balance/:cryptoType - Should return 404 for non-existent wallet', async () => {
      const response = await request(app)
        .get('/api/wallets/balance/ETH')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('wallet not found');
    });
  });

  describe('Transaction Sending', () => {
    beforeEach(async () => {
      // Create test wallet with balance
      const walletResponse = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'ETH' });
      
      testWallet = walletResponse.body.data;

      // Mock balance for testing
      await testDb('wallets')
        .where('id', testWallet.id)
        .update({ balance: '1.0' });
    });

    test('POST /api/transactions/send - Should send transaction successfully', async () => {
      const response = await request(app)
        .post('/api/transactions/send')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          cryptoType: 'ETH',
          recipientAddress: '0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8',
          amount: '0.1'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Successfully sent');
      expect(response.body.data.txHash).toBeDefined();
      expect(response.body.data.from).toBe(testWallet.address);
      expect(response.body.data.amount).toBe('0.1');
      expect(response.body.data.currency).toBe('ETH');
    });

    test('POST /api/transactions/send - Should reject insufficient balance', async () => {
      const response = await request(app)
        .post('/api/transactions/send')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          cryptoType: 'ETH',
          recipientAddress: '0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8',
          amount: '2.0'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Insufficient balance');
    });

    test('POST /api/transactions/send - Should reject invalid recipient address', async () => {
      const response = await request(app)
        .post('/api/transactions/send')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          cryptoType: 'ETH',
          recipientAddress: 'invalid-address',
          amount: '0.1'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid');
    });
  });

  describe('Transaction History', () => {
    beforeEach(async () => {
      // Create test wallet
      const walletResponse = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'ETH' });
      
      testWallet = walletResponse.body.data;

      // Create test transaction
      await testDb('crypto_transactions').insert({
        user_id: testUserId,
        wallet_id: testWallet.id,
        type: 'send',
        amount: '0.1',
        currency: 'ETH',
        recipient_address: '0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8',
        sender_address: testWallet.address,
        transaction_hash: '0x1234567890abcdef',
        status: 'completed',
        created_at: new Date(),
        updated_at: new Date()
      });
    });

    test('GET /api/transactions/history/:cryptoType - Should retrieve transaction history', async () => {
      const response = await request(app)
        .get(`/api/transactions/history/${testWallet.cryptoType}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.cryptoType).toBe(testWallet.cryptoType);
      expect(response.body.data.transactions).toHaveLength(1);
      expect(response.body.data.transactions[0].amount).toBe('0.1');
      expect(response.body.data.transactions[0].type).toBe('send');
    });

    test('GET /api/transactions/history/:cryptoType - Should respect limit parameter', async () => {
      const response = await request(app)
        .get(`/api/transactions/history/${testWallet.cryptoType}?limit=10`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.transactions.length).toBeLessThanOrEqual(10);
    });
  });

  describe('DEX Swap', () => {
    beforeEach(async () => {
      // Create test wallets
      const ethWalletResponse = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'ETH' });
      
      testWallet = ethWalletResponse.body.data;

      // Mock balance for testing
      await testDb('wallets')
        .where('id', testWallet.id)
        .update({ balance: '1.0' });
    });

    test('POST /api/dex/swap - Should execute swap successfully', async () => {
      const response = await request(app)
        .post('/api/dex/swap')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          fromCurrency: 'ETH',
          toCurrency: 'USDT',
          amount: '0.1'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Successfully swapped');
      expect(response.body.data.txHash).toBeDefined();
      expect(response.body.data.fromToken).toBe('ETH');
      expect(response.body.data.toToken).toBe('USDT');
      expect(response.body.data.quote).toBeDefined();
    });

    test('POST /api/dex/swap - Should reject same currency swap', async () => {
      const response = await request(app)
        .post('/api/dex/swap')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          fromCurrency: 'ETH',
          toCurrency: 'ETH',
          amount: '0.1'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('same currency');
    });
  });

  describe('Fiat Purchase', () => {
    test('POST /api/fiat/buy-crypto - Should initiate purchase successfully', async () => {
      const response = await request(app)
        .post('/api/fiat/buy-crypto')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          cryptoType: 'BTC',
          fiatAmount: '100',
          fiatCurrency: 'USD',
          paymentMethod: 'card',
          userInfo: {
            firstName: 'John',
            lastName: 'Doe',
            email: 'john.doe@example.com',
            phone: '+1234567890',
            country: 'US',
            address: '123 Main St',
            city: 'New York',
            state: 'NY',
            postalCode: '10001'
          }
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Purchase initiated');
      expect(response.body.data.orderId).toBeDefined();
      expect(response.body.data.provider).toBeDefined();
      expect(response.body.data.paymentUrl).toBeDefined();
    });

    test('POST /api/fiat/buy-crypto - Should reject invalid user info', async () => {
      const response = await request(app)
        .post('/api/fiat/buy-crypto')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          cryptoType: 'BTC',
          fiatAmount: '100',
          fiatCurrency: 'USD',
          paymentMethod: 'card',
          userInfo: {
            firstName: 'John',
            // Missing required fields
            email: 'invalid-email'
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('required');
    });
  });

  describe('Gas Estimation', () => {
    beforeEach(async () => {
      // Create test wallet
      const walletResponse = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ cryptoType: 'ETH' });
      
      testWallet = walletResponse.body.data;
    });

    test('GET /api/wallets/gas-estimate/:cryptoType/:to/:amount - Should estimate gas fees', async () => {
      const response = await request(app)
        .get(`/api/wallets/gas-estimate/${testWallet.cryptoType}/0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8/0.1`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.cryptoType).toBe(testWallet.cryptoType);
      expect(response.body.data.gasEstimate).toBeDefined();
      expect(response.body.data.estimatedFee).toBeDefined();
      expect(response.body.data.network).toBeDefined();
    });
  });

  describe('Supported Cryptocurrencies', () => {
    test('GET /api/wallets/supported-cryptos - Should return supported cryptocurrencies', async () => {
      const response = await request(app)
        .get('/api/wallets/supported-cryptos')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).toHaveProperty('symbol');
      expect(response.body.data[0]).toHaveProperty('network');
      expect(response.body.data[0]).toHaveProperty('coinType');
      expect(response.body.data[0]).toHaveProperty('decimals');
    });
  });

  describe('Error Handling', () => {
    test('Should handle missing authentication', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .send({ cryptoType: 'BTC' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Access token required');
    });

    test('Should handle invalid authentication', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', 'Bearer invalid-token')
        .send({ cryptoType: 'BTC' });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid or expired token');
    });

    test('Should handle missing required fields', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('required');
    });
  });

  describe('Security Tests', () => {
    test('Should sanitize input data', async () => {
      const response = await request(app)
        .post('/api/wallets/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ 
          cryptoType: '<script>alert("xss")</script>BTC',
          extraField: 'malicious data'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('Should rate limit requests', async () => {
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          request(app)
            .post('/api/wallets/create')
            .set('Authorization', `Bearer ${authToken}`)
            .send({ cryptoType: 'BTC' })
        );
      }

      const responses = await Promise.all(promises);
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      
      // Should have some rate limited responses
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });
});

// Integration tests for blockchain connectivity
describe('Blockchain Integration Tests', () => {
  let authToken;
  let testUserId;

  beforeAll(async () => {
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send({
        firstName: 'Blockchain',
        lastName: 'Test',
        email: 'blockchain@example.com',
        password: 'testpassword123'
      });
    
    authToken = userResponse.body.token;
    testUserId = userResponse.body.user.id;
  });

  afterAll(async () => {
    await testDb('users').where('id', testUserId).del();
  });

  test('Should connect to Ethereum network', async () => {
    const response = await request(app)
      .post('/api/wallets/create')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ cryptoType: 'ETH' });

    expect(response.status).toBe(201);
    expect(response.body.data.network).toBe('ethereum');
  });

  test('Should connect to Bitcoin network', async () => {
    const response = await request(app)
      .post('/api/wallets/create')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ cryptoType: 'BTC' });

    expect(response.status).toBe(201);
    expect(response.body.data.network).toBe('bitcoin');
  });

  test('Should connect to BSC network', async () => {
    const response = await request(app)
      .post('/api/wallets/create')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ cryptoType: 'BNB' });

    expect(response.status).toBe(201);
    expect(response.body.data.network).toBe('bsc');
  });
});

// Performance tests
describe('Performance Tests', () => {
  let authToken;
  let testUserId;

  beforeAll(async () => {
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send({
        firstName: 'Performance',
        lastName: 'Test',
        email: 'performance@example.com',
        password: 'testpassword123'
      });
    
    authToken = userResponse.body.token;
    testUserId = userResponse.body.user.id;
  });

  afterAll(async () => {
    await testDb('users').where('id', testUserId).del();
  });

  test('Wallet creation should complete within 5 seconds', async () => {
    const startTime = Date.now();
    
    const response = await request(app)
      .post('/api/wallets/create')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ cryptoType: 'ETH' });

    const endTime = Date.now();
    const duration = endTime - startTime;

    expect(response.status).toBe(201);
    expect(duration).toBeLessThan(5000);
  });

  test('Balance retrieval should complete within 3 seconds', async () => {
    // Create wallet first
    const walletResponse = await request(app)
      .post('/api/wallets/create')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ cryptoType: 'BTC' });

    const startTime = Date.now();
    
    const response = await request(app)
      .get(`/api/wallets/balance/${walletResponse.body.data.cryptoType}`)
      .set('Authorization', `Bearer ${authToken}`);

    const endTime = Date.now();
    const duration = endTime - startTime;

    expect(response.status).toBe(200);
    expect(duration).toBeLessThan(3000);
  });
});
