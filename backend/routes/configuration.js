const express = require('express');
const router = express.Router();
const ConfigurationValidationService = require('../services/configurationValidationService');
const { authenticateToken } = require('../middleware/auth');
const ErrorHandlingService = require('../services/errorHandlingService');

const configValidator = new ConfigurationValidationService();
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
 * GET /api/configuration/validate
 * Validate current configuration (admin only)
 */
router.get('/validate', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const validationResult = configValidator.validateConfiguration();
    
    res.json({
      success: true,
      data: validationResult
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/configuration/summary
 * Get configuration summary (admin only)
 */
router.get('/summary', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const summary = configValidator.getConfigurationSummary();
    
    res.json({
      success: true,
      data: summary
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * POST /api/configuration/test
 * Test configuration connections (admin only)
 */
router.post('/test', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { section } = req.body;
    
    let testResult;
    
    if (section) {
      // Test specific section
      switch (section) {
        case 'database':
          testResult = await configValidator.testDatabaseConnection();
          break;
        case 'blockchain':
          testResult = await configValidator.testBlockchainConnections();
          break;
        case 'payments':
          testResult = await configValidator.testPaymentProviderConnections();
          break;
        case 'email':
          testResult = await configValidator.testEmailConfiguration();
          break;
        default:
          throw errorHandler.createValidationError(`Unknown section: ${section}`);
      }
    } else {
      // Test all sections
      testResult = await configValidator.runAllTests();
    }
    
    res.json({
      success: true,
      data: testResult
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/configuration/health
 * Get configuration health status (public endpoint)
 */
router.get('/health', async (req, res) => {
  try {
    const validationResult = configValidator.validateConfiguration();
    
    if (validationResult.isValid) {
      res.json({
        success: true,
        status: 'healthy',
        message: 'Configuration is valid',
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(503).json({
        success: false,
        status: 'unhealthy',
        message: 'Configuration validation failed',
        errors: validationResult.errors.length,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'unhealthy',
      message: 'Configuration health check failed',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/configuration/errors
 * Get configuration validation errors (admin only)
 */
router.get('/errors', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const errors = configValidator.getValidationErrors();
    
    res.json({
      success: true,
      data: {
        errors,
        count: errors.length
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * POST /api/configuration/validate-section
 * Validate specific configuration section (admin only)
 */
router.post('/validate-section', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { section, config } = req.body;
    
    if (!section || !config) {
      throw errorHandler.createValidationError('Section and config are required');
    }
    
    const validationResult = configValidator.validateSection(section, config);
    
    res.json({
      success: true,
      data: validationResult
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/configuration/environment
 * Get environment information (admin only)
 */
router.get('/environment', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const environment = {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: environment
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/configuration/required
 * Get list of required configuration variables (admin only)
 */
router.get('/required', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const requiredVars = [
      'NODE_ENV',
      'PORT',
      'DATABASE_URL',
      'DB_HOST',
      'DB_PORT',
      'DB_NAME',
      'DB_USER',
      'DB_PASSWORD',
      'JWT_SECRET',
      'MASTER_ENCRYPTION_KEY',
      'ETHEREUM_RPC_URL',
      'BSC_RPC_URL',
      'POLYGON_RPC_URL',
      'ARBITRUM_RPC_URL',
      'OPTIMISM_RPC_URL',
      'BASE_RPC_URL',
      'LINEA_RPC_URL',
      'AVALANCHE_RPC_URL',
      'CELO_RPC_URL',
      'ZKSYNC_RPC_URL',
      'MANTLE_RPC_URL',
      'OPBNB_RPC_URL',
      'SCROLL_RPC_URL',
      'SEI_RPC_URL',
      'SWELLCHAIN_RPC_URL',
      'UNICHAIN_RPC_URL',
      'PAYSTACK_SECRET_KEY',
      'PAYSTACK_PUBLIC_KEY',
      'FLUTTERWAVE_SECRET_KEY',
      'FLUTTERWAVE_PUBLIC_KEY',
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_USER',
      'SMTP_PASSWORD',
      'SMTP_FROM'
    ];
    
    const optionalVars = [
      'COINGECKO_API_KEY',
      'REDIS_URL',
      'REDIS_HOST',
      'REDIS_PORT',
      'REDIS_PASSWORD',
      'LOG_LEVEL',
      'LOG_FILE',
      'MONITORING_ENABLED',
      'METRICS_ENABLED',
      'RATE_LIMIT_WINDOW_MS',
      'RATE_LIMIT_MAX_REQUESTS',
      'CORS_ORIGIN',
      'MAX_FILE_SIZE',
      'SESSION_SECRET',
      'API_VERSION',
      'FEATURE_CRYPTO_TRADING',
      'FEATURE_FIAT_TRADING',
      'FEATURE_SWAP',
      'FEATURE_STAKING',
      'MAINTENANCE_MODE',
      'MAINTENANCE_MESSAGE'
    ];
    
    res.json({
      success: true,
      data: {
        required: requiredVars,
        optional: optionalVars,
        total: requiredVars.length + optionalVars.length
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

/**
 * GET /api/configuration/status
 * Get configuration status (public endpoint)
 */
router.get('/status', async (req, res) => {
  try {
    const validationResult = configValidator.validateConfiguration();
    const summary = configValidator.getConfigurationSummary();
    
    const status = {
      isValid: validationResult.isValid,
      environment: summary.environment,
      features: summary.features,
      maintenance: summary.maintenance,
      timestamp: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: status
    });

  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Configuration status check failed',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
