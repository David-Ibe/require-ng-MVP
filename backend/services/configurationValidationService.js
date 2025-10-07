const Joi = require('joi');
const logger = require('../utils/logger');
const SecureLoggingService = require('./secureLoggingService');

/**
 * Configuration Validation Service
 * Validates environment variables and configuration
 */
class ConfigurationValidationService {
  constructor() {
    this.secureLogger = new SecureLoggingService();
    this.validationErrors = [];
    this.configSchema = this.createConfigSchema();
  }

  /**
   * Create configuration schema
   */
  createConfigSchema() {
    return Joi.object({
      // Server Configuration
      NODE_ENV: Joi.string()
        .valid('development', 'production', 'test', 'staging')
        .default('development')
        .required(),
      
      PORT: Joi.number()
        .integer()
        .min(1000)
        .max(65535)
        .default(5000)
        .required(),
      
      HOST: Joi.string()
        .hostname()
        .default('localhost')
        .required(),

      // Database Configuration
      DATABASE_URL: Joi.string()
        .uri()
        .required()
        .description('PostgreSQL database connection URL'),
      
      DB_HOST: Joi.string()
        .hostname()
        .default('localhost'),
      
      DB_PORT: Joi.number()
        .integer()
        .min(1)
        .max(65535)
        .default(5432),
      
      DB_NAME: Joi.string()
        .min(1)
        .required(),
      
      DB_USER: Joi.string()
        .min(1)
        .required(),
      
      DB_PASSWORD: Joi.string()
        .min(1)
        .required(),

      // Security Configuration
      JWT_SECRET: Joi.string()
        .min(32)
        .required()
        .description('JWT secret key (minimum 32 characters)'),
      
      MASTER_ENCRYPTION_KEY: Joi.string()
        .min(32)
        .required()
        .description('Master encryption key for sensitive data'),
      
      ENCRYPTION_SECRET: Joi.string()
        .min(32)
        .default(Joi.ref('JWT_SECRET')),

      // Blockchain Configuration
      ETHEREUM_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Ethereum RPC endpoint'),
      
      BSC_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('BSC RPC endpoint'),
      
      POLYGON_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Polygon RPC endpoint'),
      
      ARBITRUM_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Arbitrum RPC endpoint'),
      
      OPTIMISM_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Optimism RPC endpoint'),
      
      BASE_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Base RPC endpoint'),
      
      LINEA_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Linea RPC endpoint'),
      
      AVALANCHE_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Avalanche RPC endpoint'),
      
      CELO_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Celo RPC endpoint'),
      
      ZKSYNC_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('zkSync RPC endpoint'),
      
      MANTLE_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Mantle RPC endpoint'),
      
      OPBNB_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('opBNB RPC endpoint'),
      
      SCROLL_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Scroll RPC endpoint'),
      
      SEI_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Sei RPC endpoint'),
      
      SWELLCHAIN_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Swellchain RPC endpoint'),
      
      UNICHAIN_RPC_URL: Joi.string()
        .uri()
        .required()
        .description('Unichain RPC endpoint'),

      // Payment Provider Configuration
      PAYSTACK_SECRET_KEY: Joi.string()
        .min(1)
        .required()
        .description('Paystack secret key'),
      
      PAYSTACK_PUBLIC_KEY: Joi.string()
        .min(1)
        .required()
        .description('Paystack public key'),
      
      FLUTTERWAVE_SECRET_KEY: Joi.string()
        .min(1)
        .required()
        .description('Flutterwave secret key'),
      
      FLUTTERWAVE_PUBLIC_KEY: Joi.string()
        .min(1)
        .required()
        .description('Flutterwave public key'),

      // Exchange Rate Configuration
      COINGECKO_API_KEY: Joi.string()
        .min(1)
        .optional()
        .description('CoinGecko API key for rate limits'),

      // Email Configuration
      SMTP_HOST: Joi.string()
        .hostname()
        .required()
        .description('SMTP server hostname'),
      
      SMTP_PORT: Joi.number()
        .integer()
        .min(1)
        .max(65535)
        .default(587),
      
      SMTP_USER: Joi.string()
        .email()
        .required()
        .description('SMTP username'),
      
      SMTP_PASSWORD: Joi.string()
        .min(1)
        .required()
        .description('SMTP password'),
      
      SMTP_FROM: Joi.string()
        .email()
        .required()
        .description('Default sender email address'),

      // Redis Configuration (optional)
      REDIS_URL: Joi.string()
        .uri()
        .optional()
        .description('Redis connection URL'),
      
      REDIS_HOST: Joi.string()
        .hostname()
        .default('localhost'),
      
      REDIS_PORT: Joi.number()
        .integer()
        .min(1)
        .max(65535)
        .default(6379),
      
      REDIS_PASSWORD: Joi.string()
        .optional(),

      // Logging Configuration
      LOG_LEVEL: Joi.string()
        .valid('error', 'warn', 'info', 'debug')
        .default('info'),
      
      LOG_FILE: Joi.string()
        .default('logs/combined.log'),

      // Monitoring Configuration
      MONITORING_ENABLED: Joi.boolean()
        .default(true),
      
      METRICS_ENABLED: Joi.boolean()
        .default(true),

      // Rate Limiting Configuration
      RATE_LIMIT_WINDOW_MS: Joi.number()
        .integer()
        .min(1000)
        .default(900000), // 15 minutes
      
      RATE_LIMIT_MAX_REQUESTS: Joi.number()
        .integer()
        .min(1)
        .default(100),

      // CORS Configuration
      CORS_ORIGIN: Joi.string()
        .default('*')
        .description('CORS allowed origins'),

      // File Upload Configuration
      MAX_FILE_SIZE: Joi.number()
        .integer()
        .min(1024)
        .default(5242880) // 5MB
        .description('Maximum file upload size in bytes'),

      // Session Configuration
      SESSION_SECRET: Joi.string()
        .min(32)
        .default(Joi.ref('JWT_SECRET')),

      // API Configuration
      API_VERSION: Joi.string()
        .default('v1')
        .description('API version'),

      // Feature Flags
      FEATURE_CRYPTO_TRADING: Joi.boolean()
        .default(true),
      
      FEATURE_FIAT_TRADING: Joi.boolean()
        .default(true),
      
      FEATURE_SWAP: Joi.boolean()
        .default(true),
      
      FEATURE_STAKING: Joi.boolean()
        .default(false),

      // Maintenance Mode
      MAINTENANCE_MODE: Joi.boolean()
        .default(false),
      
      MAINTENANCE_MESSAGE: Joi.string()
        .default('System is under maintenance. Please try again later.')
    });
  }

  /**
   * Validate configuration
   */
  validateConfiguration() {
    try {
      const config = process.env;
      
      const { error, value } = this.configSchema.validate(config, {
        abortEarly: false,
        allowUnknown: true,
        stripUnknown: true
      });

      if (error) {
        this.validationErrors = error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message,
          type: detail.type
        }));

        this.secureLogger.error('Configuration validation failed', {
          errors: this.validationErrors
        });

        return {
          isValid: false,
          errors: this.validationErrors,
          config: null
        };
      }

      this.secureLogger.info('Configuration validation successful');
      
      return {
        isValid: true,
        errors: [],
        config: value
      };

    } catch (error) {
      this.secureLogger.error('Configuration validation error:', { error: error.message });
      return {
        isValid: false,
        errors: [{ field: 'validation', message: error.message, type: 'error' }],
        config: null
      };
    }
  }

  /**
   * Validate specific configuration section
   */
  validateSection(section, config) {
    try {
      const schemas = {
        database: Joi.object({
          DATABASE_URL: Joi.string().uri().required(),
          DB_HOST: Joi.string().hostname().required(),
          DB_PORT: Joi.number().integer().min(1).max(65535).required(),
          DB_NAME: Joi.string().min(1).required(),
          DB_USER: Joi.string().min(1).required(),
          DB_PASSWORD: Joi.string().min(1).required()
        }),
        
        security: Joi.object({
          JWT_SECRET: Joi.string().min(32).required(),
          MASTER_ENCRYPTION_KEY: Joi.string().min(32).required(),
          ENCRYPTION_SECRET: Joi.string().min(32).required()
        }),
        
        blockchain: Joi.object({
          // Only require RPC URLs for supported cryptocurrencies
          ETHEREUM_RPC_URL: Joi.string().uri().required(),
          BSC_RPC_URL: Joi.string().uri().required(),
          // Optional RPC URLs for other chains (not required)
          POLYGON_RPC_URL: Joi.string().uri().optional(),
          ARBITRUM_RPC_URL: Joi.string().uri().optional(),
          OPTIMISM_RPC_URL: Joi.string().uri().optional(),
          BASE_RPC_URL: Joi.string().uri().optional(),
          LINEA_RPC_URL: Joi.string().uri().optional(),
          AVALANCHE_RPC_URL: Joi.string().uri().optional(),
          CELO_RPC_URL: Joi.string().uri().optional(),
          ZKSYNC_RPC_URL: Joi.string().uri().optional(),
          MANTLE_RPC_URL: Joi.string().uri().optional(),
          OPBNB_RPC_URL: Joi.string().uri().optional(),
          SCROLL_RPC_URL: Joi.string().uri().optional(),
          SEI_RPC_URL: Joi.string().uri().optional(),
          SWELLCHAIN_RPC_URL: Joi.string().uri().optional(),
          UNICHAIN_RPC_URL: Joi.string().uri().optional()
        }),
        
        payments: Joi.object({
          PAYSTACK_SECRET_KEY: Joi.string().min(1).required(),
          PAYSTACK_PUBLIC_KEY: Joi.string().min(1).required(),
          FLUTTERWAVE_SECRET_KEY: Joi.string().min(1).required(),
          FLUTTERWAVE_PUBLIC_KEY: Joi.string().min(1).required()
        }),
        
        email: Joi.object({
          SMTP_HOST: Joi.string().hostname().required(),
          SMTP_PORT: Joi.number().integer().min(1).max(65535).required(),
          SMTP_USER: Joi.string().email().required(),
          SMTP_PASSWORD: Joi.string().min(1).required(),
          SMTP_FROM: Joi.string().email().required()
        })
      };

      const schema = schemas[section];
      if (!schema) {
        throw new Error(`Unknown configuration section: ${section}`);
      }

      const { error, value } = schema.validate(config, {
        abortEarly: false,
        allowUnknown: true,
        stripUnknown: true
      });

      if (error) {
        const errors = error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message,
          type: detail.type
        }));

        return {
          isValid: false,
          errors,
          config: null
        };
      }

      return {
        isValid: true,
        errors: [],
        config: value
      };

    } catch (error) {
      this.secureLogger.error(`Configuration section validation error (${section}):`, { error: error.message });
      return {
        isValid: false,
        errors: [{ field: 'validation', message: error.message, type: 'error' }],
        config: null
      };
    }
  }

  /**
   * Test database connection
   */
  async testDatabaseConnection() {
    try {
      const { db: knex } = require('../config/database');
      await knex.raw('SELECT 1');
      
      this.secureLogger.info('Database connection test successful');
      return { success: true, message: 'Database connection successful' };

    } catch (error) {
      this.secureLogger.error('Database connection test failed:', { error: error.message });
      return { success: false, message: error.message };
    }
  }

  /**
   * Test blockchain connections
   */
  async testBlockchainConnections() {
    try {
      const results = {};
      const { ethers } = require('ethers');
      
      const rpcUrls = {
        ethereum: process.env.ETHEREUM_RPC_URL,
        bsc: process.env.BSC_RPC_URL,
        polygon: process.env.POLYGON_RPC_URL,
        arbitrum: process.env.ARBITRUM_RPC_URL,
        optimism: process.env.OPTIMISM_RPC_URL,
        base: process.env.BASE_RPC_URL,
        linea: process.env.LINEA_RPC_URL,
        avalanche: process.env.AVALANCHE_RPC_URL,
        celo: process.env.CELO_RPC_URL,
        zksync: process.env.ZKSYNC_RPC_URL,
        mantle: process.env.MANTLE_RPC_URL,
        opbnb: process.env.OPBNB_RPC_URL,
        scroll: process.env.SCROLL_RPC_URL,
        sei: process.env.SEI_RPC_URL,
        swellchain: process.env.SWELLCHAIN_RPC_URL,
        unichain: process.env.UNICHAIN_RPC_URL
      };

      for (const [network, url] of Object.entries(rpcUrls)) {
        try {
          if (url) {
            const provider = new ethers.JsonRpcProvider(url);
            await provider.getBlockNumber();
            results[network] = { success: true, message: 'Connection successful' };
          } else {
            results[network] = { success: false, message: 'RPC URL not configured' };
          }
        } catch (error) {
          results[network] = { success: false, message: error.message };
        }
      }

      this.secureLogger.info('Blockchain connections test completed', results);
      return results;

    } catch (error) {
      this.secureLogger.error('Blockchain connections test failed:', { error: error.message });
      return { error: error.message };
    }
  }

  /**
   * Test payment provider connections
   */
  async testPaymentProviderConnections() {
    try {
      const results = {};
      
      // Test Paystack
      try {
        const paystack = require('paystack')(process.env.PAYSTACK_SECRET_KEY);
        const response = await paystack.transaction.list({ perPage: 1 });
        results.paystack = { success: true, message: 'Connection successful' };
      } catch (error) {
        results.paystack = { success: false, message: error.message };
      }

      // Test Flutterwave
      try {
        const Flutterwave = require('flutterwave-node-v3');
        const flw = new Flutterwave(process.env.FLUTTERWAVE_PUBLIC_KEY, process.env.FLUTTERWAVE_SECRET_KEY);
        const response = await flw.Transaction.verify({ id: 'test' });
        results.flutterwave = { success: true, message: 'Connection successful' };
      } catch (error) {
        results.flutterwave = { success: false, message: error.message };
      }

      this.secureLogger.info('Payment provider connections test completed', results);
      return results;

    } catch (error) {
      this.secureLogger.error('Payment provider connections test failed:', { error: error.message });
      return { error: error.message };
    }
  }

  /**
   * Test email configuration
   */
  async testEmailConfiguration() {
    try {
      const nodemailer = require('nodemailer');
      
      const transporter = nodemailer.createTransporter({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: process.env.SMTP_PORT == 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD
        }
      });

      await transporter.verify();
      
      this.secureLogger.info('Email configuration test successful');
      return { success: true, message: 'Email configuration successful' };

    } catch (error) {
      this.secureLogger.error('Email configuration test failed:', { error: error.message });
      return { success: false, message: error.message };
    }
  }

  /**
   * Run all configuration tests
   */
  async runAllTests() {
    try {
      const results = {
        configuration: this.validateConfiguration(),
        database: await this.testDatabaseConnection(),
        blockchain: await this.testBlockchainConnections(),
        payments: await this.testPaymentProviderConnections(),
        email: await this.testEmailConfiguration()
      };

      const allSuccessful = Object.values(results).every(result => 
        result.success !== false && result.isValid !== false
      );

      this.secureLogger.info('Configuration tests completed', {
        allSuccessful,
        results
      });

      return {
        success: allSuccessful,
        results
      };

    } catch (error) {
      this.secureLogger.error('Configuration tests failed:', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get configuration summary
   */
  getConfigurationSummary() {
    const config = process.env;
    
    return {
      environment: config.NODE_ENV,
      port: config.PORT,
      host: config.HOST,
      database: {
        host: config.DB_HOST,
        port: config.DB_PORT,
        name: config.DB_NAME,
        user: config.DB_USER
      },
      security: {
        jwtSecret: config.JWT_SECRET ? '***configured***' : 'missing',
        encryptionKey: config.MASTER_ENCRYPTION_KEY ? '***configured***' : 'missing'
      },
      blockchain: {
        ethereum: config.ETHEREUM_RPC_URL ? 'configured' : 'missing',
        bsc: config.BSC_RPC_URL ? 'configured' : 'missing',
        polygon: config.POLYGON_RPC_URL ? 'configured' : 'missing'
      },
      payments: {
        paystack: config.PAYSTACK_SECRET_KEY ? 'configured' : 'missing',
        flutterwave: config.FLUTTERWAVE_SECRET_KEY ? 'configured' : 'missing'
      },
      email: {
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        user: config.SMTP_USER
      },
      features: {
        crypto: config.FEATURE_CRYPTO_TRADING === 'true',
        fiat: config.FEATURE_FIAT_TRADING === 'true',
        swap: config.FEATURE_SWAP === 'true',
        staking: config.FEATURE_STAKING === 'true'
      },
      maintenance: config.MAINTENANCE_MODE === 'true'
    };
  }

  /**
   * Get validation errors
   */
  getValidationErrors() {
    return this.validationErrors;
  }
}

module.exports = ConfigurationValidationService;
