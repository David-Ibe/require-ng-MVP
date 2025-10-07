const express = require('express');
const databaseOptimization = require('../services/databaseOptimizationService');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * Get database performance metrics
 * GET /api/database/performance
 */
router.get('/performance', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const metrics = databaseOptimization.getPerformanceMetrics();
    
    res.json({
      success: true,
      data: metrics,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting database performance metrics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get database performance metrics',
      error: error.message
    });
  }
});

/**
 * Run database maintenance
 * POST /api/database/maintenance
 */
router.post('/maintenance', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await databaseOptimization.runMaintenance();
    
    res.json({
      success: true,
      message: 'Database maintenance completed successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error running database maintenance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to run database maintenance',
      error: error.message
    });
  }
});

/**
 * Explain query execution plan
 * POST /api/database/explain
 */
router.post('/explain', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { query, params = [] } = req.body;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query is required'
      });
    }
    
    const plan = await databaseOptimization.explainQuery(query, params);
    
    res.json({
      success: true,
      data: plan,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error explaining query:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to explain query',
      error: error.message
    });
  }
});

/**
 * Optimize a specific query
 * POST /api/database/optimize
 */
router.post('/optimize', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { query, params = [] } = req.body;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query is required'
      });
    }
    
    const result = await databaseOptimization.optimizeQuery(query, params);
    
    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error optimizing query:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to optimize query',
      error: error.message
    });
  }
});

/**
 * Get database health status
 * GET /api/database/health
 */
router.get('/health', async (req, res) => {
  try {
    const metrics = databaseOptimization.getPerformanceMetrics();
    
    // Determine health status based on metrics
    const hasSlowQueries = metrics.slowQueries.length > 0;
    const hasUnusedIndexes = metrics.recommendations.some(rec => rec.type === 'unused_indexes');
    const hasVacuumNeeded = metrics.recommendations.some(rec => rec.type === 'vacuum_needed');
    const hasConnectionIssues = metrics.recommendations.some(rec => rec.type === 'connection_pool');
    
    const healthStatus = {
      status: 'healthy',
      issues: [],
      warnings: []
    };
    
    if (hasSlowQueries || hasConnectionIssues) {
      healthStatus.status = 'degraded';
      healthStatus.issues.push('Performance issues detected');
    }
    
    if (hasUnusedIndexes) {
      healthStatus.warnings.push('Unused indexes detected');
    }
    
    if (hasVacuumNeeded) {
      healthStatus.warnings.push('Tables need vacuuming');
    }
    
    res.json({
      success: true,
      data: {
        status: healthStatus.status,
        issues: healthStatus.issues,
        warnings: healthStatus.warnings,
        recommendations: metrics.recommendations,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error checking database health:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check database health',
      error: error.message
    });
  }
});

module.exports = router;
