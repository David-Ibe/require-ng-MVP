const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { db } = require('../../config/database');

// Minimal admin auth: email/password -> JWT (http-only cookie)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required' });
    }
    const admin = await db('admin_users').where({ email }).first();
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (admin.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Account suspended' });
    }
    const token = jwt.sign({ sub: admin.id, role: admin.role, scope: 'admin' }, process.env.ADMIN_JWT_SECRET || 'dev-admin-secret', { expiresIn: '2h' });
    res.cookie('admin_token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 2 * 60 * 60 * 1000 });
    res.json({ success: true, data: { id: admin.id, email: admin.email, role: admin.role } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Login failed' });
  }
});

router.post('/logout', async (_req, res) => {
  res.clearCookie('admin_token');
  res.json({ success: true });
});

// Ensure tables exist (dev helper)
async function ensureAdminTables() {
  try {
    const hasAdmins = await db.schema.hasTable('admin_users');
    if (!hasAdmins) {
      await db.schema.createTable('admin_users', (t) => {
        t.increments('id').primary();
        t.string('email').unique().notNullable();
        t.string('password_hash').notNullable();
        t.string('role').notNullable();
        t.string('status').notNullable().defaultTo('active');
        t.timestamp('created_at').defaultTo(db.fn.now());
        t.timestamp('updated_at').defaultTo(db.fn.now());
      });
    }
    const hasAudit = await db.schema.hasTable('audit_logs');
    if (!hasAudit) {
      await db.schema.createTable('audit_logs', (t) => {
        t.increments('id').primary();
        t.integer('admin_id');
        t.string('action');
        t.string('subject_type');
        t.string('subject_id');
        t.text('payload');
        t.string('ip');
        t.timestamp('created_at').defaultTo(db.fn.now());
      });
    }
  } catch (_) {
    // ignore
  }
}

// DEV ONLY: bootstrap an initial admin if none exists
router.post('/dev-bootstrap', async (req, res) => {
  try {
    if ((process.env.NODE_ENV || 'development') === 'production') {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    await ensureAdminTables();
    const email = req.body?.email || process.env.ADMIN_DEV_EMAIL || 'admin@example.com';
    const password = req.body?.password || process.env.ADMIN_DEV_PASSWORD || 'Admin123!';
    const role = req.body?.role || 'SuperAdmin';
    const existing = await db('admin_users').where({ email }).first().catch(() => null);
    if (existing) return res.json({ success: true, message: 'Admin already exists', data: { id: existing.id, email: existing.email } });
    const hash = await bcrypt.hash(password, 10);
    const [row] = await db('admin_users').insert({ email, password_hash: hash, role, status: 'active', created_at: new Date(), updated_at: new Date() }).returning('*');
    return res.json({ success: true, data: { id: row?.id, email } });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Bootstrap failed' });
  }
});

router.get('/me', async (req, res) => {
  try {
    const token = req.cookies?.admin_token;
    if (!token) return res.status(401).json({ success: false, message: 'Not authenticated' });
    const payload = jwt.verify(token, process.env.ADMIN_JWT_SECRET || 'dev-admin-secret');
    res.json({ success: true, data: payload });
  } catch (_e) {
    res.status(401).json({ success: false, message: 'Not authenticated' });
  }
});

module.exports = router;


