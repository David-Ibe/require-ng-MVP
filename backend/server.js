// Load environment variables
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');

// Import services
const blockchainService = require('./services/blockchainService');
const depositMonitorService = require('./services/depositMonitorService');
const ConfigurationValidationService = require('./services/configurationValidationService');
const ErrorHandlingService = require('./services/errorHandlingService');
const PerformanceMiddleware = require('./middleware/performance');
const logger = require('./utils/logger');

// Import routes
const authRoutes = require('./routes/auth');
const walletRoutes = require('./routes/wallets');
const cryptoRoutes = require('./routes/crypto');
const paymentsRoutes = require('./routes/payments');
const fiatWalletRoutes = require('./routes/fiat-wallets');
const swapRoutes = require('./routes/swap');
const exchangeRoutes = require('./routes/exchange-rates');
const transactionsRoutes = require('./routes/transactions');
const financialLedgerRoutes = require('./routes/financial-ledger');
const depositRoutes = require('./routes/deposits');
const monitoringRoutes = require('./routes/monitoring');
const configurationRoutes = require('./routes/configuration');

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize performance middleware
const performanceMiddleware = new PerformanceMiddleware();

// Enhanced security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// Rate limiting - More lenient for development
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 1000, // Increased from 100 to 1000 for development
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil(parseInt(process.env.RATE_LIMIT_WINDOW) / 1000 / 60)
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for localhost in development
    return process.env.NODE_ENV === 'development' && 
           (req.ip === '127.0.0.1' || req.ip === '::1' || req.ip === '::ffff:127.0.0.1');
  }
});

app.use('/api/', limiter);

// Performance middleware
app.use(performanceMiddleware.performanceMonitoring());
app.use(performanceMiddleware.responseTime());
app.use(performanceMiddleware.memoryUsage());
app.use(performanceMiddleware.databaseMonitoring());
app.use(performanceMiddleware.connectionPooling());
app.use(performanceMiddleware.memoryOptimization());

// Compression
app.use(performanceMiddleware.compression());

// CORS configuration
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:8080',
    'http://localhost:3000',
    'http://localhost:8080',
    'http://127.0.0.1:8080',
    'http://127.0.0.1:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Body parsing middleware with size limits
app.use(performanceMiddleware.requestSizeLimit('10mb'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const blockchainStats = blockchainService.getNetworkStats();
    const depositStats = depositMonitorService.getStats();
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      blockchain: blockchainStats,
      deposits: depositStats,
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Blockchain status endpoint
app.get('/api/blockchain/status', async (req, res) => {
  try {
    const status = blockchainService.getNetworkStatus();
    res.json({
      success: true,
      data: status,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Failed to get blockchain status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Deposit monitoring status endpoint
app.get('/api/deposits/status', async (req, res) => {
  try {
    const stats = depositMonitorService.getStats();
    res.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Failed to get deposit status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API routes with performance optimization
app.use('/api/auth', performanceMiddleware.userRateLimit(900000, 50), authRoutes);
app.use('/api/wallets', performanceMiddleware.userRateLimit(900000, 200), walletRoutes);
app.use('/api/crypto', performanceMiddleware.userRateLimit(900000, 100), cryptoRoutes);
app.use('/api/payments', performanceMiddleware.userRateLimit(900000, 50), paymentsRoutes);
app.use('/api/fiat-wallets', performanceMiddleware.userRateLimit(900000, 100), fiatWalletRoutes);
app.use('/api/swap', performanceMiddleware.userRateLimit(900000, 20), swapRoutes);
app.use('/api/exchange-rates', performanceMiddleware.cacheMiddleware(60), exchangeRoutes);
app.use('/api/transactions', performanceMiddleware.userRateLimit(900000, 300), transactionsRoutes);
app.use('/api/financial-ledger', performanceMiddleware.userRateLimit(900000, 100), financialLedgerRoutes);
app.use('/api/deposits', performanceMiddleware.userRateLimit(900000, 100), depositRoutes);
app.use('/api/monitoring', performanceMiddleware.apiRateLimit(900000, 50), monitoringRoutes);
app.use('/api/configuration', performanceMiddleware.apiRateLimit(900000, 20), configurationRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.originalUrl
  });
});

// Global error handler
app.use((error, req, res, next) => {
  const errorHandler = new ErrorHandlingService();
  errorHandler.handleError(error, req, res);
});

/**
 * Validate configuration before starting services
 */
async function validateConfiguration() {
  try {
    logger.info('🔍 Validating configuration...');
    
    const configValidator = new ConfigurationValidationService();
    const validationResult = configValidator.validateConfiguration();
    
    if (!validationResult.isValid) {
      logger.error('❌ Configuration validation failed:');
      validationResult.errors.forEach(error => {
        logger.error(`  - ${error.field}: ${error.message}`);
      });
      
      if (process.env.NODE_ENV === 'production') {
        logger.error('💥 Exiting due to configuration errors in production');
        process.exit(1);
      } else {
        logger.warn('⚠️  Continuing with invalid configuration in development mode');
      }
    } else {
      logger.info('✅ Configuration validation successful');
    }
    
    return validationResult;
    
  } catch (error) {
    logger.error('❌ Configuration validation error:', error);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
    return { isValid: false, errors: [{ field: 'validation', message: error.message }] };
  }
}

/**
 * Initialize blockchain infrastructure and start services
 */
async function initializeServices() {
  try {
    logger.info('🚀 Initializing blockchain infrastructure...');
    
    // Initialize blockchain service
    await blockchainService.initialize();
    
    // Start deposit monitoring service
    // TEMPORARILY DISABLED: This service overwrites swap balance changes
    // await depositMonitorService.start();
    
    // Warm up cache
    await performanceMiddleware.getCachingService().warmUpCache();
    
    logger.info('✅ All services initialized successfully');
    
  } catch (error) {
    logger.error('❌ Failed to initialize services:', error);
    // Don't exit, continue with basic functionality
  }
}

/**
 * Graceful shutdown handler
 */
async function gracefulShutdown(signal) {
  logger.info(`🛑 Received ${signal}. Starting graceful shutdown...`);
  
  try {
    // Stop deposit monitoring
    await depositMonitorService.stop();
    
    // Close cache connections
    await performanceMiddleware.getCachingService().close();
    
    logger.info('✅ Graceful shutdown completed');
    process.exit(0);
    
  } catch (error) {
    logger.error('❌ Error during graceful shutdown:', error);
    process.exit(1);
  }
}

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

/**
 * Start the server
 */
async function startServer() {
  try {
    // Validate configuration first
    await validateConfiguration();
    
    // Initialize services
    await initializeServices();
    
    // Start HTTP server
    const server = app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
      logger.info(`📊 Blockchain status: http://localhost:${PORT}/api/blockchain/status`);
      logger.info(`💰 Deposit status: http://localhost:${PORT}/api/deposits/status`);
      logger.info(`🔧 Configuration: http://localhost:${PORT}/api/configuration/health`);
      logger.info(`📈 Monitoring: http://localhost:${PORT}/api/monitoring/health`);
    });
    
    // Handle server errors
    server.on('error', (error) => {
      if (error.syscall !== 'listen') {
        throw error;
      }
      
      switch (error.code) {
        case 'EACCES':
          logger.error(`Port ${PORT} requires elevated privileges`);
          process.exit(1);
          break;
        case 'EADDRINUSE':
          logger.error(`Port ${PORT} is already in use`);
          process.exit(1);
          break;
        default:
          throw error;
      }
    });
    
  } catch (error) {
    logger.error('💥 Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server if this file is run directly
if (require.main === module) {
  startServer();
}

module.exports = app;
