const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { supabaseAdmin } = require('../../config/supabase');

function requireAdmin(roleOrRoles) {
  const roles = Array.isArray(roleOrRoles) ? roleOrRoles : [roleOrRoles];
  return (req, res, next) => {
    try {
      const token = req.cookies?.admin_token;
      if (!token) return res.status(401).json({ success: false, message: 'Not authenticated' });
      const payload = jwt.verify(token, process.env.ADMIN_JWT_SECRET || 'dev-admin-secret');
      if (payload.scope !== 'admin' || (roles.length && !roles.includes(payload.role))) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
      req.admin = payload;
      next();
    } catch (_e) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
  };
}

// GET /api/admin/kyc/pending
router.get('/pending', requireAdmin(['SuperAdmin','KYCManager']), async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const offset = (page - 1) * limit;
    const rows = await db('users').where({ kyc_status: 'pending' }).orderBy('kyc_submitted_at', 'asc').limit(limit).offset(offset);
    const [{ count }] = await db('users').where({ kyc_status: 'pending' }).count('* as count');
    res.json({ success: true, data: rows, pagination: { page, limit, total: parseInt(count) } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to fetch pending KYC' });
  }
});

// GET /api/admin/kyc/:userId
router.get('/:userId', requireAdmin(['SuperAdmin','KYCManager']), async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await db('users').where({ id: userId }).first();
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    // Assuming documents paths are stored on users.kyc_documents
    let documents = [];
    try { documents = JSON.parse(user.kyc_documents || '[]'); } catch (_) {}
    res.json({ success: true, data: { user: {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      kyc_status: user.kyc_status,
      kyc_level: user.kyc_level,
      kyc_submitted_at: user.kyc_submitted_at
    }, documents } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to fetch KYC submission' });
  }
});

// POST /api/admin/kyc/approve/:userId
router.post('/approve/:userId', requireAdmin(['SuperAdmin','KYCManager']), async (req, res) => {
  try {
    const { userId } = req.params;
    await db('users').where({ id: userId }).update({ kyc_status: 'approved', kyc_verified_at: new Date(), updated_at: new Date() });
    await db('audit_logs').insert({ admin_id: req.admin.sub, action: 'KYC_APPROVE', subject_type: 'user', subject_id: userId, payload: JSON.stringify({}), created_at: new Date() }).catch(() => {});
    
    // Broadcast real-time update
    const adminWebSocket = req.app.locals.adminWebSocket;
    if (adminWebSocket && adminWebSocket.hasConnections()) {
      adminWebSocket.broadcastKYCUpdate({
        kycAction: { userId: parseInt(userId), action: 'approved' },
        timestamp: new Date().toISOString()
      });
    }
    
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to approve KYC' });
  }
});

// POST /api/admin/kyc/reject/:userId
router.post('/reject/:userId', requireAdmin(['SuperAdmin','KYCManager']), async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason, notes } = req.body || {};
    await db('users').where({ id: userId }).update({ kyc_status: 'rejected', kyc_rejection_reason: reason || 'unspecified', updated_at: new Date() });
    await db('audit_logs').insert({ admin_id: req.admin.sub, action: 'KYC_REJECT', subject_type: 'user', subject_id: userId, payload: JSON.stringify({ reason, notes }), created_at: new Date() }).catch(() => {});
    
    // Broadcast real-time update
    const adminWebSocket = req.app.locals.adminWebSocket;
    if (adminWebSocket && adminWebSocket.hasConnections()) {
      adminWebSocket.broadcastKYCUpdate({
        kycAction: { userId: parseInt(userId), action: 'rejected', reason },
        timestamp: new Date().toISOString()
      });
    }
    
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to reject KYC' });
  }
});

module.exports = router;


