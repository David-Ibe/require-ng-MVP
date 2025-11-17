const express = require('express');
const router = express.Router();
const MonitoringService = require('../services/monitoringService');
const { authenticateToken } = require('../middleware/auth');
const ErrorHandlingService = require('../services/errorHandlingService');

const monitoringService = new MonitoringService();
const errorHandler = new ErrorHandlingService();

// Middleware to check if user is admin (implement based on your admin system)
const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }
};

/**
 * GET /api/monitoring/health
 * Get application health status
 */
router.get('/health', async (req, res) => {
  try {
    const healthStatus = monitoringService.getHealthStatus();
    
    // Determine overall health
    const overallHealth = Object.values(healthStatus).every(
      check => check.status === 'healthy'
    ) ? 'healthy' : 'unhealthy';

    res.json({
      success: true,
      data: {
        status: overallHealth,
        checks: healthStatus,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/monitoring/metrics
 * Get application metrics (admin only)
 */
router.get('/metrics', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const metrics = monitoringService.getMetrics();
    
    res.json({
      success: true,
      data: {
        metrics,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/monitoring/alerts
 * Get active alerts (admin only)
 */
router.get('/alerts', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const alerts = monitoringService.getActiveAlerts();
    
    res.json({
      success: true,
      data: {
        alerts,
        count: alerts.length,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/monitoring/dashboard
 * Get monitoring dashboard data (admin only)
 */
router.get('/dashboard', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const dashboardData = monitoringService.getDashboardData();
    
    res.json({
      success: true,
      data: dashboardData
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/monitoring/system
 * Get system information (admin only)
 */
router.get('/system', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const os = require('os');
    const process = require('process');
    
    const systemInfo = {
      platform: os.platform(),
      arch: os.arch(),
      release: os.release(),
      uptime: os.uptime(),
      loadAverage: os.loadavg(),
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
      cpus: os.cpus().length,
      nodeVersion: process.version,
      processUptime: process.uptime(),
      processMemory: process.memoryUsage(),
      environment: process.env.NODE_ENV
    };

    res.json({
      success: true,
      data: systemInfo
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/monitoring/database
 * Get database statistics (admin only)
 */
router.get('/database', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { db: knex } = require('../config/supabase');
    
    const [
      connectionStats,
      tableStats,
      slowQueries
    ] = await Promise.all([
      // Connection statistics
      knex.raw(`
        SELECT 
          state,
          COUNT(*) as count
        FROM pg_stat_activity
        WHERE datname = current_database()
        GROUP BY state
      `),
      
      // Table statistics
      knex.raw(`
        SELECT 
          schemaname,
          tablename,
          n_tup_ins as inserts,
          n_tup_upd as updates,
          n_tup_del as deletes,
          n_live_tup as live_tuples,
          n_dead_tup as dead_tuples
        FROM pg_stat_user_tables
        ORDER BY n_live_tup DESC
      `),
      
      // Slow queries (if available)
      knex.raw(`
        SELECT 
          query,
          calls,
          total_time,
          mean_time,
          rows
        FROM pg_stat_statements
        ORDER BY mean_time DESC
        LIMIT 10
      `).catch(() => ({ rows: [] })) // Handle case where extension is not available
    ]);

    const databaseInfo = {
      connections: connectionStats.rows,
      tables: tableStats.rows,
      slowQueries: slowQueries.rows
    };

    res.json({
      success: true,
      data: databaseInfo
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/monitoring/business
 * Get business metrics (admin only)
 */
router.get('/business', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { db: knex } = require('../config/supabase');
    
    const [
      userStats,
      walletStats,
      transactionStats,
      volumeStats
    ] = await Promise.all([
      // User statistics
      knex.raw(`
        SELECT 
          kyc_status,
          COUNT(*) as count
        FROM users
        GROUP BY kyc_status
      `),
      
      // Wallet statistics
      knex.raw(`
        SELECT 
          crypto_type,
          COUNT(*) as count,
          SUM(balance::numeric) as total_balance
        FROM wallets
        WHERE status = 'active'
        GROUP BY crypto_type
      `),
      
      // Transaction statistics
      knex.raw(`
        SELECT 
          type,
          status,
          COUNT(*) as count,
          SUM(amount::numeric) as total_amount
        FROM crypto_transactions
        GROUP BY type, status
      `),
      
      // Volume statistics
      knex.raw(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as transaction_count,
          SUM(amount::numeric) as total_volume
        FROM crypto_transactions
        WHERE status = 'completed'
        AND created_at >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `)
    ]);

    const businessInfo = {
      users: userStats.rows,
      wallets: walletStats.rows,
      transactions: transactionStats.rows,
      volume: volumeStats.rows
    };

    res.json({
      success: true,
      data: businessInfo
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * POST /api/monitoring/optimize
 * Trigger database optimization (admin only)
 */
router.post('/optimize', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const DatabaseOptimizationService = require('../services/databaseOptimizationService');
    const dbOptimizer = new DatabaseOptimizationService();
    
    await dbOptimizer.optimizeDatabase();
    
    res.json({
      success: true,
      message: 'Database optimization completed'
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * POST /api/monitoring/clear-cache
 * Clear monitoring cache (admin only)
 */
router.post('/clear-cache', authenticateToken, requireAdmin, async (req, res) => {
  try {
    monitoringService.clearOldAlerts();
    
    res.json({
      success: true,
      message: 'Monitoring cache cleared'
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/monitoring/logs
 * Get recent logs (admin only)
 */
router.get('/logs', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { level = 'info', limit = 100 } = req.query;
    const fs = require('fs');
    const path = require('path');
    
    const logFile = path.join(__dirname, '../logs/combined.log');
    
    if (!fs.existsSync(logFile)) {
      return res.json({
        success: true,
        data: {
          logs: [],
          message: 'No log file found'
        }
      });
    }
    
    const logContent = fs.readFileSync(logFile, 'utf8');
    const logLines = logContent.split('\n').filter(line => line.trim());
    
    // Filter by level and limit
    const filteredLogs = logLines
      .filter(line => line.includes(`"level":"${level}"`))
      .slice(-limit)
      .map(line => {
        try {
          return JSON.parse(line);
        } catch (e) {
          return { message: line, timestamp: new Date().toISOString() };
        }
      });

    res.json({
      success: true,
      data: {
        logs: filteredLogs,
        count: filteredLogs.length,
        level,
        limit
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/monitoring/status
 * Get simple status check (public endpoint)
 */
router.get('/status', async (req, res) => {
  try {
    const healthStatus = monitoringService.getHealthStatus();
    const overallHealth = Object.values(healthStatus).every(
      check => check.status === 'healthy'
    );

    res.status(overallHealth ? 200 : 503).json({
      success: overallHealth,
      status: overallHealth ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'unhealthy',
      error: 'Health check failed',
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
