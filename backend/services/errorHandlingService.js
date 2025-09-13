const logger = require('../utils/logger');
const SecureLoggingService = require('./secureLoggingService');

/**
 * Standardized Error Handling Service
 * Provides consistent error types and handling across the application
 */
class ErrorHandlingService {
  constructor() {
    this.secureLogger = new SecureLoggingService();
  }

  /**
   * Application Error Base Class
   */
  static AppError = class extends Error {
    constructor(message, statusCode, isOperational = true, code = null) {
      super(message);
      this.name = this.constructor.name;
      this.statusCode = statusCode;
      this.isOperational = isOperational;
      this.code = code;
      this.timestamp = new Date().toISOString();
      
      Error.captureStackTrace(this, this.constructor);
    }
  };

  /**
   * Validation Error
   */
  static ValidationError = class extends ErrorHandlingService.AppError {
    constructor(message, field = null) {
      super(message, 400, true, 'VALIDATION_ERROR');
      this.field = field;
    }
  };

  /**
   * Authentication Error
   */
  static AuthenticationError = class extends ErrorHandlingService.AppError {
    constructor(message = 'Authentication failed') {
      super(message, 401, true, 'AUTHENTICATION_ERROR');
    }
  };

  /**
   * Authorization Error
   */
  static AuthorizationError = class extends ErrorHandlingService.AppError {
    constructor(message = 'Access denied') {
      super(message, 403, true, 'AUTHORIZATION_ERROR');
    }
  };

  /**
   * Not Found Error
   */
  static NotFoundError = class extends ErrorHandlingService.AppError {
    constructor(message = 'Resource not found') {
      super(message, 404, true, 'NOT_FOUND_ERROR');
    }
  };

  /**
   * Conflict Error
   */
  static ConflictError = class extends ErrorHandlingService.AppError {
    constructor(message = 'Resource conflict') {
      super(message, 409, true, 'CONFLICT_ERROR');
    }
  };

  /**
   * Rate Limit Error
   */
  static RateLimitError = class extends ErrorHandlingService.AppError {
    constructor(message = 'Rate limit exceeded') {
      super(message, 429, true, 'RATE_LIMIT_ERROR');
    }
  };

  /**
   * External Service Error
   */
  static ExternalServiceError = class extends ErrorHandlingService.AppError {
    constructor(service, message = 'External service error') {
      super(`${service}: ${message}`, 502, true, 'EXTERNAL_SERVICE_ERROR');
      this.service = service;
    }
  };

  /**
   * Database Error
   */
  static DatabaseError = class extends ErrorHandlingService.AppError {
    constructor(message = 'Database operation failed') {
      super(message, 500, true, 'DATABASE_ERROR');
    }
  };

  /**
   * Blockchain Error
   */
  static BlockchainError = class extends ErrorHandlingService.AppError {
    constructor(network, message = 'Blockchain operation failed') {
      super(`${network}: ${message}`, 502, true, 'BLOCKCHAIN_ERROR');
      this.network = network;
    }
  };

  /**
   * Wallet Error
   */
  static WalletError = class extends ErrorHandlingService.AppError {
    constructor(cryptoType, message = 'Wallet operation failed') {
      super(`${cryptoType}: ${message}`, 400, true, 'WALLET_ERROR');
      this.cryptoType = cryptoType;
    }
  };

  /**
   * Transaction Error
   */
  static TransactionError = class extends ErrorHandlingService.AppError {
    constructor(transactionId, message = 'Transaction failed') {
      super(`${transactionId}: ${message}`, 400, true, 'TRANSACTION_ERROR');
      this.transactionId = transactionId;
    }
  };

  /**
   * Payment Error
   */
  static PaymentError = class extends ErrorHandlingService.AppError {
    constructor(provider, message = 'Payment processing failed') {
      super(`${provider}: ${message}`, 400, true, 'PAYMENT_ERROR');
      this.provider = provider;
    }
  };

  /**
   * Configuration Error
   */
  static ConfigurationError = class extends ErrorHandlingService.AppError {
    constructor(message = 'Configuration error') {
      super(message, 500, true, 'CONFIGURATION_ERROR');
    }
  };

  /**
   * Security Error
   */
  static SecurityError = class extends ErrorHandlingService.AppError {
    constructor(message = 'Security violation') {
      super(message, 403, true, 'SECURITY_ERROR');
    }
  };

  /**
   * Handle and format errors
   */
  handleError(error, req = null, res = null) {
    // Log the error securely
    this.secureLogger.error('Error occurred', {
      error: error.message,
      stack: error.stack,
      statusCode: error.statusCode,
      code: error.code,
      url: req?.url,
      method: req?.method,
      userId: req?.user?.id ? this.secureLogger.hashUserId(req.user.id) : null,
      ip: req?.ip,
      userAgent: req?.get('User-Agent')
    });

    // If response object is provided, send error response
    if (res) {
      const statusCode = error.statusCode || 500;
      const isDevelopment = process.env.NODE_ENV === 'development';
      
      const errorResponse = {
        success: false,
        error: {
          message: error.message,
          code: error.code,
          timestamp: error.timestamp || new Date().toISOString()
        }
      };

      // Include stack trace in development
      if (isDevelopment && error.stack) {
        errorResponse.error.stack = error.stack;
      }

      // Include additional details for operational errors
      if (error.isOperational !== false) {
        if (error.field) errorResponse.error.field = error.field;
        if (error.service) errorResponse.error.service = error.service;
        if (error.network) errorResponse.error.network = error.network;
        if (error.cryptoType) errorResponse.error.cryptoType = error.cryptoType;
        if (error.transactionId) errorResponse.error.transactionId = error.transactionId;
        if (error.provider) errorResponse.error.provider = error.provider;
      }

      res.status(statusCode).json(errorResponse);
    }

    return error;
  }

  /**
   * Create validation error
   */
  createValidationError(message, field = null) {
    return new ErrorHandlingService.ValidationError(message, field);
  }

  /**
   * Create authentication error
   */
  createAuthenticationError(message = 'Authentication failed') {
    return new ErrorHandlingService.AuthenticationError(message);
  }

  /**
   * Create authorization error
   */
  createAuthorizationError(message = 'Access denied') {
    return new ErrorHandlingService.AuthorizationError(message);
  }

  /**
   * Create not found error
   */
  createNotFoundError(message = 'Resource not found') {
    return new ErrorHandlingService.NotFoundError(message);
  }

  /**
   * Create conflict error
   */
  createConflictError(message = 'Resource conflict') {
    return new ErrorHandlingService.ConflictError(message);
  }

  /**
   * Create rate limit error
   */
  createRateLimitError(message = 'Rate limit exceeded') {
    return new ErrorHandlingService.RateLimitError(message);
  }

  /**
   * Create external service error
   */
  createExternalServiceError(service, message = 'External service error') {
    return new ErrorHandlingService.ExternalServiceError(service, message);
  }

  /**
   * Create database error
   */
  createDatabaseError(message = 'Database operation failed') {
    return new ErrorHandlingService.DatabaseError(message);
  }

  /**
   * Create blockchain error
   */
  createBlockchainError(network, message = 'Blockchain operation failed') {
    return new ErrorHandlingService.BlockchainError(network, message);
  }

  /**
   * Create wallet error
   */
  createWalletError(cryptoType, message = 'Wallet operation failed') {
    return new ErrorHandlingService.WalletError(cryptoType, message);
  }

  /**
   * Create transaction error
   */
  createTransactionError(transactionId, message = 'Transaction failed') {
    return new ErrorHandlingService.TransactionError(transactionId, message);
  }

  /**
   * Create payment error
   */
  createPaymentError(provider, message = 'Payment processing failed') {
    return new ErrorHandlingService.PaymentError(provider, message);
  }

  /**
   * Create configuration error
   */
  createConfigurationError(message = 'Configuration error') {
    return new ErrorHandlingService.ConfigurationError(message);
  }

  /**
   * Create security error
   */
  createSecurityError(message = 'Security violation') {
    return new ErrorHandlingService.SecurityError(message);
  }

  /**
   * Wrap async function with error handling
   */
  asyncHandler(fn) {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }

  /**
   * Validate required fields
   */
  validateRequiredFields(data, requiredFields) {
    const missingFields = [];
    
    for (const field of requiredFields) {
      if (data[field] === undefined || data[field] === null || data[field] === '') {
        missingFields.push(field);
      }
    }
    
    if (missingFields.length > 0) {
      throw this.createValidationError(
        `Missing required fields: ${missingFields.join(', ')}`,
        missingFields[0]
      );
    }
  }

  /**
   * Validate field types
   */
  validateFieldTypes(data, fieldTypes) {
    for (const [field, expectedType] of Object.entries(fieldTypes)) {
      const value = data[field];
      const actualType = typeof value;
      
      if (value !== null && actualType !== expectedType) {
        throw this.createValidationError(
          `Field '${field}' must be of type ${expectedType}, got ${actualType}`,
          field
        );
      }
    }
  }

  /**
   * Validate field values
   */
  validateFieldValues(data, fieldValidators) {
    for (const [field, validator] of Object.entries(fieldValidators)) {
      const value = data[field];
      
      if (value !== undefined && value !== null && !validator(value)) {
        throw this.createValidationError(
          `Field '${field}' has invalid value`,
          field
        );
      }
    }
  }

  /**
   * Handle database errors
   */
  handleDatabaseError(error) {
    if (error.code === '23505') { // Unique constraint violation
      return this.createConflictError('Resource already exists');
    } else if (error.code === '23503') { // Foreign key constraint violation
      return this.createValidationError('Referenced resource does not exist');
    } else if (error.code === '23502') { // Not null constraint violation
      return this.createValidationError('Required field is missing');
    } else if (error.code === '23514') { // Check constraint violation
      return this.createValidationError('Field value violates constraint');
    } else {
      return this.createDatabaseError(error.message);
    }
  }

  /**
   * Handle external service errors
   */
  handleExternalServiceError(service, error) {
    if (error.code === 'ECONNREFUSED') {
      return this.createExternalServiceError(service, 'Service unavailable');
    } else if (error.code === 'ETIMEDOUT') {
      return this.createExternalServiceError(service, 'Service timeout');
    } else if (error.status === 401) {
      return this.createExternalServiceError(service, 'Authentication failed');
    } else if (error.status === 403) {
      return this.createExternalServiceError(service, 'Access denied');
    } else if (error.status === 404) {
      return this.createExternalServiceError(service, 'Resource not found');
    } else if (error.status >= 500) {
      return this.createExternalServiceError(service, 'Service error');
    } else {
      return this.createExternalServiceError(service, error.message);
    }
  }

  /**
   * Handle blockchain errors
   */
  handleBlockchainError(network, error) {
    if (error.code === 'INSUFFICIENT_FUNDS') {
      return this.createBlockchainError(network, 'Insufficient funds');
    } else if (error.code === 'INVALID_ADDRESS') {
      return this.createBlockchainError(network, 'Invalid address');
    } else if (error.code === 'INVALID_AMOUNT') {
      return this.createBlockchainError(network, 'Invalid amount');
    } else if (error.code === 'NETWORK_ERROR') {
      return this.createBlockchainError(network, 'Network error');
    } else if (error.code === 'TIMEOUT') {
      return this.createBlockchainError(network, 'Transaction timeout');
    } else {
      return this.createBlockchainError(network, error.message);
    }
  }

  /**
   * Get error statistics
   */
  getErrorStats() {
    return {
      errorTypes: [
        'ValidationError', 'AuthenticationError', 'AuthorizationError',
        'NotFoundError', 'ConflictError', 'RateLimitError',
        'ExternalServiceError', 'DatabaseError', 'BlockchainError',
        'WalletError', 'TransactionError', 'PaymentError',
        'ConfigurationError', 'SecurityError'
      ]
    };
  }
}

module.exports = ErrorHandlingService;
