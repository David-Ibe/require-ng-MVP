const express = require('express');
const request = require('supertest');

// Mock DB before importing middleware to avoid knex config usage
jest.mock('../../config/database', () => ({ db: () => ({ where: () => ({ first: async () => ({ id: 1, status: 'active' }) }) }) }));

const { require2FA } = require('../../middleware/auth');

jest.mock('speakeasy', () => ({
  totp: { verify: jest.fn(({ token }) => token === '123456') }
}), { virtual: true });

describe('require2FA middleware', () => {
  const app = express();
  app.use(express.json());
  app.post('/secure-op', (req, res, next) => { req.user = { id: 1, two_fa_enabled: true, two_fa_secret: 'BASE32SECRET' }; next(); }, require2FA, (req, res) => res.json({ ok: true }));

  it('rejects when 2FA enabled but code missing', async () => {
    const res = await request(app).post('/secure-op').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Two-factor authentication code required/i);
  });

  it('rejects invalid 2FA code', async () => {
    const res = await request(app).post('/secure-op').send({ twoFactorCode: '000000' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid two-factor/i);
  });

  it('allows valid 2FA code', async () => {
    const res = await request(app).post('/secure-op').send({ twoFactorCode: '123456' });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
