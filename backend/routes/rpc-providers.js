const express = require('express');
const rpcProviderService = require('../services/rpcProviderService');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * Get RPC provider status for all networks
 * GET /api/rpc-providers/status
 */
router.get('/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const status = rpcProviderService.getProviderStatus();
    
    res.json({
      success: true,
      data: status,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting RPC provider status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get RPC provider status',
      error: error.message
    });
  }
});

/**
 * Force health check for a specific network
 * POST /api/rpc-providers/health-check
 */
router.post('/health-check', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { network } = req.body;
    
    if (!network) {
      return res.status(400).json({
        success: false,
        message: 'Network is required'
      });
    }
    
    const result = await rpcProviderService.forceHealthCheck(network);
    
    res.json({
      success: true,
      data: result,
      message: `Health check completed for ${network}`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error performing health check:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform health check',
      error: error.message
    });
  }
});

/**
 * Reset circuit breaker for a specific provider
 * POST /api/rpc-providers/reset-circuit-breaker
 */
router.post('/reset-circuit-breaker', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { network, providerIndex } = req.body;
    
    if (!network || providerIndex === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Network and providerIndex are required'
      });
    }
    
    rpcProviderService.resetCircuitBreaker(network, providerIndex);
    
    res.json({
      success: true,
      message: `Circuit breaker reset for ${network} provider ${providerIndex + 1}`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error resetting circuit breaker:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset circuit breaker',
      error: error.message
    });
  }
});

/**
 * Test RPC provider connectivity
 * POST /api/rpc-providers/test
 */
router.post('/test', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { network, providerIndex = 0 } = req.body;
    
    if (!network) {
      return res.status(400).json({
        success: false,
        message: 'Network is required'
      });
    }
    
    const { provider, providerInfo } = rpcProviderService.getProvider(network, {
      forcePrimary: true
    });
    
    // Test basic connectivity
    const startTime = Date.now();
    const blockNumber = await provider.getBlockNumber();
    const responseTime = Date.now() - startTime;
    
    res.json({
      success: true,
      data: {
        network,
        provider: providerInfo.config.provider,
        url: providerInfo.config.url.substring(0, 50) + '...',
        blockNumber,
        responseTime: `${responseTime}ms`,
        isHealthy: providerInfo.isHealthy,
        consecutiveFailures: providerInfo.consecutiveFailures
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error testing RPC provider:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to test RPC provider',
      error: error.message
    });
  }
});

/**
 * Get RPC provider health summary
 * GET /api/rpc-providers/health
 */
router.get('/health', async (req, res) => {
  try {
    const status = rpcProviderService.getProviderStatus();
    
    // Calculate overall health
    let totalProviders = 0;
    let healthyProviders = 0;
    let issues = [];
    let warnings = [];
    
    for (const [network, networkStatus] of Object.entries(status)) {
      totalProviders += networkStatus.totalProviders;
      healthyProviders += networkStatus.healthyProviders;
      
      if (networkStatus.healthyProviders === 0) {
        issues.push(`No healthy providers for ${network}`);
      } else if (networkStatus.healthyProviders < networkStatus.totalProviders / 2) {
        warnings.push(`Low provider availability for ${network} (${networkStatus.healthyProviders}/${networkStatus.totalProviders})`);
      }
    }
    
    const healthPercentage = totalProviders > 0 ? (healthyProviders / totalProviders) * 100 : 0;
    
    let overallStatus = 'healthy';
    if (issues.length > 0) {
      overallStatus = 'critical';
    } else if (warnings.length > 0 || healthPercentage < 80) {
      overallStatus = 'degraded';
    }
    
    res.json({
      success: true,
      data: {
        status: overallStatus,
        healthPercentage: Math.round(healthPercentage),
        totalProviders,
        healthyProviders,
        issues,
        warnings,
        networks: Object.keys(status).map(network => ({
          network,
          ...status[network]
        }))
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting RPC provider health:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get RPC provider health',
      error: error.message
    });
  }
});

module.exports = router;
