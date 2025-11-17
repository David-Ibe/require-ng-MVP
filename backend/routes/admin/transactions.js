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

// GET /api/admin/transactions - Get all transactions
router.get('/', requireAdmin(['SuperAdmin', 'TransactionManager']), async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 100);
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const type = req.query.type || 'all';
    const status = req.query.status || 'all';

    let query = db('crypto_transactions as ct')
      .select(
        'ct.id',
        'ct.user_id',
        'u.email as user_email',
        'u.first_name',
        'u.last_name',
        'ct.type',
        'ct.currency',
        'ct.amount',
        'ct.ngn_value',
        'ct.status',
        'ct.network',
        'ct.created_at',
        'ct.updated_at'
      )
      .leftJoin('users as u', 'ct.user_id', 'u.id');

    // Apply search filter
    if (search) {
      query = query.where(function() {
        this.where('ct.id', 'ilike', `%${search}%`)
            .orWhere('u.email', 'ilike', `%${search}%`)
            .orWhere('ct.currency', 'ilike', `%${search}%`);
      });
    }

    // Apply type filter
    if (type !== 'all') {
      query = query.where('ct.type', type);
    }

    // Apply status filter
    if (status !== 'all') {
      query = query.where('ct.status', status);
    }

    const transactions = await query
      .orderBy('ct.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    // Get total count for pagination
    let totalQuery = db('crypto_transactions as ct').count('* as count');
    if (search) {
      totalQuery = totalQuery.where(function() {
        this.where('ct.id', 'ilike', `%${search}%`)
            .orWhere('u.email', 'ilike', `%${search}%`)
            .orWhere('ct.currency', 'ilike', `%${search}%`);
      });
    }
    if (type !== 'all') {
      totalQuery = totalQuery.where('ct.type', type);
    }
    if (status !== 'all') {
      totalQuery = totalQuery.where('ct.status', status);
    }
    const totalCount = await totalQuery.first();

    // Get summary statistics
    const summaryQuery = db('crypto_transactions as ct')
      .select(
        db.raw('COUNT(*) as total_transactions'),
        db.raw('SUM(CASE WHEN ct.status = \'completed\' THEN 1 ELSE 0 END) as completed_transactions'),
        db.raw('SUM(CASE WHEN ct.status = \'pending\' THEN 1 ELSE 0 END) as pending_transactions'),
        db.raw('SUM(CASE WHEN ct.status = \'failed\' THEN 1 ELSE 0 END) as failed_transactions'),
        db.raw('SUM(CASE WHEN ct.ngn_value IS NOT NULL THEN CAST(ct.ngn_value AS DECIMAL) ELSE 0 END) as total_volume')
      );

    const summary = await summaryQuery.first();

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page,
          limit,
          total: parseInt(totalCount.count),
          pages: Math.ceil(totalCount.count / limit)
        },
        summary: {
          totalTransactions: parseInt(summary.total_transactions),
          completedTransactions: parseInt(summary.completed_transactions),
          pendingTransactions: parseInt(summary.pending_transactions),
          failedTransactions: parseInt(summary.failed_transactions),
          totalVolume: parseFloat(summary.total_volume) || 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transactions' });
  }
});

// GET /api/admin/transactions/:transactionId - Get specific transaction
router.get('/:transactionId', requireAdmin(['SuperAdmin', 'TransactionManager']), async (req, res) => {
  try {
    const { transactionId } = req.params;
    
    const transaction = await db('crypto_transactions as ct')
      .select(
        'ct.*',
        'u.email as user_email',
        'u.first_name',
        'u.last_name',
        'u.phone_number'
      )
      .leftJoin('users as u', 'ct.user_id', 'u.id')
      .where('ct.id', transactionId)
      .first();

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({
      success: true,
      data: { transaction }
    });
  } catch (error) {
    console.error('Error fetching transaction:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transaction' });
  }
});

// PUT /api/admin/transactions/:transactionId/status - Update transaction status
router.put('/:transactionId/status', requireAdmin(['SuperAdmin', 'TransactionManager']), async (req, res) => {
  try {
    const { transactionId } = req.params;
    const { status, notes } = req.body;

    if (!['pending', 'processing', 'completed', 'failed', 'cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    await db('crypto_transactions')
      .where('id', transactionId)
      .update({ 
        status, 
        updated_at: new Date(),
        admin_notes: notes || null
      });

    // Log the action
    await db('audit_logs').insert({
      admin_id: req.admin.sub,
      action: 'TRANSACTION_STATUS_UPDATE',
      subject_type: 'transaction',
      subject_id: transactionId,
      payload: JSON.stringify({ status, notes }),
      created_at: new Date()
    }).catch(() => {});

    // Get updated transaction for broadcasting
    const updatedTransaction = await db('crypto_transactions as ct')
      .select(
        'ct.*',
        'u.email as user_email'
      )
      .leftJoin('users as u', 'ct.user_id', 'u.id')
      .where('ct.id', transactionId)
      .first();

    // Broadcast real-time update
    const adminWebSocket = req.app.locals.adminWebSocket;
    if (adminWebSocket && adminWebSocket.hasConnections()) {
      adminWebSocket.broadcastTransactionUpdate({
        ...updatedTransaction,
        updated_at: new Date().toISOString()
      });
    }

    res.json({ success: true, message: 'Transaction status updated successfully' });
  } catch (error) {
    console.error('Error updating transaction status:', error);
    res.status(500).json({ success: false, message: 'Failed to update transaction status' });
  }
});

module.exports = router;





