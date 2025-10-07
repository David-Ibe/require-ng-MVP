const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'testsecret';

jest.mock('../../services/bitcoinTransactionService', () => ({
  estimateFeeRate: jest.fn().mockResolvedValue(20),
  fetchUtxos: jest.fn().mockResolvedValue([
    { txid: 'tx1', vout: 0, value: 200000 },
  ]),
  buildAndSign: jest.fn().mockResolvedValue({ txHex: 'deadbeef', fee: 500 }),
  broadcast: jest.fn().mockResolvedValue('mock-txid-123'),
}));

jest.mock('../../config/database', () => ({
  db: (table) => ({
    where: () => ({ first: () => Promise.resolve(
      table === 'wallets' ? {
        user_id: 1,
        crypto_type: 'BTC',
        address: 'bc1qexampleaddress',
        encrypted_seed_phrase: JSON.stringify({ encrypted: 'x', iv: 'x', authTag: 'x', algorithm: 'aes-256-gcm' }),
        derivation_path: "m/44'/0'/0'/0/0",
      } : null
    ) }),
    insert: () => ({ returning: () => Promise.resolve([{ id: 1 }]) }),
  })
}));

// Patch KMS decrypt to bypass real crypto
jest.mock('../../services/enhancedKeyManagementService', () => class {
  validateAddress(addr) { return true; }
  decryptSeedPhrase() { return 'test test test test test test test test test test test ball'; }
});

jest.mock('../../middleware/auth', () => ({
  authenticateToken: (req, _res, next) => { req.user = { id: 1, status: 'active' }; next(); }
}));

jest.mock('../../middleware/kycMiddleware', () => ({
  requireKYC: () => (req, _res, next) => next(),
  bypassKYC: () => (req, _res, next) => next(),
}));

process.env.BYPASS_KYC = 'true';
const router = require('../../routes/transactions');

describe('POST /transactions/send-bitcoin', () => {
  const app = express();
  app.use(express.json());
  // Minimal auth stub: force header and bypass JWT verify inside kyc middleware
  const token = jwt.sign({ id: 1 }, 'testsecret');
  app.use((req, _res, next) => { req.headers.authorization = `Bearer ${token}`; next(); });
  app.use('/transactions', router);

  it('succeeds with mocked services', async () => {
    const res = await request(app)
      .post('/transactions/send-bitcoin')
      .send({ recipientAddress: 'bc1qrecipient', amount: 0.001 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.txid).toBe('mock-txid-123');
  });
});


