const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../../config/supabase');

function requireAdmin(roleOrRoles) {
  const roles = Array.isArray(roleOrRoles) ? roleOrRoles : [roleOrRoles];
  return async (req, res, next) => {
    try {
      const token = req.cookies?.admin_token;
      if (!token) return res.status(401).json({ success: false, message: 'Not authenticated' });
      
      // Verify with Supabase
      const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
      if (error || !user) {
        return res.status(401).json({ success: false, message: 'Not authenticated' });
      }

      // Get admin data
      const { data: admin } = await supabaseAdmin
        .from('admin_users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!admin || admin.status !== 'active') {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }

      if (roles.length && !roles.includes(admin.role)) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }

      req.admin = { sub: admin.id, role: admin.role, scope: 'admin' };
      next();
    } catch (_e) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
  };
}

// GET /api/admin/users - Get all users
router.get('/', requireAdmin(['SuperAdmin', 'UserManager']), async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 100);
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const status = req.query.status || 'all';

    let query = db('users').select(
      'id',
      'email',
      'first_name',
      'last_name',
      'phone_number',
      'kyc_status',
      'kyc_level',
      'created_at',
      'last_login',
      'status'
    );

    // Apply search filter
    if (search) {
      query = query.where(function() {
        this.where('email', 'ilike', `%${search}%`)
            .orWhere('first_name', 'ilike', `%${search}%`)
            .orWhere('last_name', 'ilike', `%${search}%`);
      });
    }

    // Apply status filter
    if (status !== 'all') {
      query = query.where('status', status);
    }

    const users = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    // Get total count for pagination
    const totalQuery = db('users');
    if (search) {
      totalQuery.where(function() {
        this.where('email', 'ilike', `%${search}%`)
            .orWhere('first_name', 'ilike', `%${search}%`)
            .orWhere('last_name', 'ilike', `%${search}%`);
      });
    }
    if (status !== 'all') {
      totalQuery.where('status', status);
    }
    const totalCount = await totalQuery.count('* as count').first();

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total: parseInt(totalCount.count),
          pages: Math.ceil(totalCount.count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// GET /api/admin/users/:userId - Get specific user
router.get('/:userId', requireAdmin(['SuperAdmin', 'UserManager']), async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await db('users')
      .select(
        'id',
        'email',
        'first_name',
        'last_name',
        'phone_number',
        'kyc_status',
        'kyc_level',
        'kyc_personal_info',
        'kyc_documents',
        'created_at',
        'last_login',
        'status',
        'updated_at'
      )
      .where('id', userId)
      .first();

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Get user's wallets
    const wallets = await db('wallets')
      .select('id', 'currency', 'wallet_type', 'balance', 'status', 'created_at')
      .where('user_id', userId);

    // Get user's recent transactions
    const recentTransactions = await db('crypto_transactions')
      .select('id', 'type', 'currency', 'amount', 'status', 'created_at')
      .where('user_id', userId)
      .orderBy('created_at', 'desc')
      .limit(10);

    res.json({
      success: true,
      data: {
        user: {
          ...user,
          wallets,
          recentTransactions
        }
      }
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
});

// PUT /api/admin/users/:userId/status - Update user status
router.put('/:userId/status', requireAdmin(['SuperAdmin', 'UserManager']), async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, reason } = req.body;

    if (!['active', 'suspended', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    await db('users')
      .where('id', userId)
      .update({ 
        status, 
        updated_at: new Date(),
        suspension_reason: reason || null
      });

    // Log the action
    await db('audit_logs').insert({
      admin_id: req.admin.sub,
      action: 'USER_STATUS_UPDATE',
      subject_type: 'user',
      subject_id: userId,
      payload: JSON.stringify({ status, reason }),
      created_at: new Date()
    }).catch(() => {});

    // Broadcast real-time update
    const adminWebSocket = req.app.locals.adminWebSocket;
    if (adminWebSocket && adminWebSocket.hasConnections()) {
      adminWebSocket.broadcastUserUpdate({
        id: parseInt(userId),
        status,
        updated_at: new Date().toISOString()
      });
    }

    res.json({ success: true, message: 'User status updated successfully' });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ success: false, message: 'Failed to update user status' });
  }
});

module.exports = router;





