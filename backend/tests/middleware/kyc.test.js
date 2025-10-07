const express = require('express');
const request = require('supertest');

jest.mock('../../knexfile', () => ({ development: {} }));
jest.mock('knex', () => () => (table) => ({
  where: () => ({ select: () => ({ first: () => Promise.resolve({ kyc_status: 'verified', kyc_level: 'enhanced', kyc_verified_at: new Date() }) }) })
}));

const kyc = require('../../middleware/kycMiddleware');

describe('requireKYC middleware', () => {
  const app = express();
  app.use(express.json());
  app.post('/kyc-op', (req, res, next) => { req.user = { id: 1 }; next(); }, kyc.requireKYC('basic'), (req, res) => res.json({ ok: true }));

  it('allows when user has sufficient KYC', async () => {
    const res = await request(app).post('/kyc-op').send({});
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
