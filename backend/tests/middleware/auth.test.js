const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

// Mock external modules BEFORE requiring middleware
jest.mock('firebase-admin', () => ({
  apps: [],
  credential: { cert: jest.fn() },
  initializeApp: jest.fn(),
  auth: jest.fn(() => ({ verifyIdToken: jest.fn().mockRejectedValue(new Error('no-firebase')) })),
}));

jest.mock('../../config/database', () => ({
  db: () => ({ where: () => ({ first: () => Promise.resolve({ id: 1, status: 'active' }) }) }),
}));

// Now require middleware
const { authenticateToken } = require('../../middleware/auth');

const app = express();
app.get('/protected', authenticateToken, (req, res) => {
  return res.json({ ok: true, userId: req.user?.id || null });
});

describe('authenticateToken middleware', () => {
  const OLD_ENV = process.env;

  beforeAll(() => {
    process.env = { ...OLD_ENV, JWT_SECRET: 'testsecret' };
  });

  afterAll(() => {
    process.env = OLD_ENV;
  });

  it('rejects when Authorization header is missing', async () => {
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects when token is invalid', async () => {
    const res = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('accepts a valid token and attaches user', async () => {
    const token = jwt.sign({ id: 1, email: 'test@example.com' }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.userId).toBe(1);
  });
});


