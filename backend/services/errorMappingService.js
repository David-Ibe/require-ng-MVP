const logger = require('../utils/logger');

/**
 * Error Mapping Service
 * Maps technical errors to user-friendly messages
 */
class ErrorMappingService {
  constructor() {
    // Error mapping configurations
    this.errorMappings = {
      // Database errors
      database: {
        'ECONNREFUSED': {
          userMessage: 'Service temporarily unavailable. Please try again in a few moments.',
          action: 'Please wait a moment and try again.',
          severity: 'error',
          retryable: true
        },
        'ENOTFOUND': {
          userMessage: 'Service temporarily unavailable. Please try again in a few moments.',
          action: 'Please wait a moment and try again.',
          severity: 'error',
          retryable: true
        },
        'ETIMEDOUT': {
          userMessage: 'Request timed out. Please try again.',
          action: 'Please try again. If the problem persists, contact support.',
          severity: 'warning',
          retryable: true
        },
        '23505': { // Unique constraint violation
          userMessage: 'This item already exists.',
          action: 'Please check your information and try again.',
          severity: 'warning',
          retryable: false
        },
        '23503': { // Foreign key constraint violation
          userMessage: 'Invalid reference. Please check your information.',
          action: 'Please verify your information and try again.',
          severity: 'error',
          retryable: false
        },
        '23502': { // Not null constraint violation
          userMessage: 'Required information is missing.',
          action: 'Please fill in all required fields and try again.',
          severity: 'warning',
          retryable: false
        }
      },
      
      // Blockchain errors
      blockchain: {
        'NETWORK_ERROR': {
          userMessage: 'Blockchain network is temporarily unavailable.',
          action: 'Please try again in a few moments.',
          severity: 'warning',
          retryable: true
        },
        'INSUFFICIENT_FUNDS': {
          userMessage: 'Insufficient balance to complete this transaction.',
          action: 'Please add funds to your wallet and try again.',
          severity: 'error',
          retryable: false
        },
        'INVALID_ADDRESS': {
          userMessage: 'The wallet address is invalid.',
          action: 'Please check the address and try again.',
          severity: 'error',
          retryable: false
        },
        'TRANSACTION_FAILED': {
          userMessage: 'Transaction could not be completed.',
          action: 'Please try again. If the problem persists, contact support.',
          severity: 'error',
          retryable: true
        },
        'GAS_PRICE_TOO_LOW': {
          userMessage: 'Network fees are too low for current conditions.',
          action: 'Please try again with higher network fees.',
          severity: 'warning',
          retryable: true
        },
        'NONCE_TOO_LOW': {
          userMessage: 'Transaction sequence number is invalid.',
          action: 'Please try again.',
          severity: 'error',
          retryable: true
        },
        'REPLACEMENT_UNDERPRICED': {
          userMessage: 'Replacement transaction has insufficient fees.',
          action: 'Please increase the network fees and try again.',
          severity: 'warning',
          retryable: true
        }
      },
      
      // Authentication errors
      auth: {
        'INVALID_TOKEN': {
          userMessage: 'Your session has expired. Please log in again.',
          action: 'Please log in to continue.',
          severity: 'error',
          retryable: false
        },
        'TOKEN_EXPIRED': {
          userMessage: 'Your session has expired. Please log in again.',
          action: 'Please log in to continue.',
          severity: 'error',
          retryable: false
        },
        'INVALID_CREDENTIALS': {
          userMessage: 'Invalid email or password.',
          action: 'Please check your credentials and try again.',
          severity: 'error',
          retryable: false
        },
        'ACCOUNT_LOCKED': {
          userMessage: 'Your account has been temporarily locked.',
          action: 'Please contact support for assistance.',
          severity: 'error',
          retryable: false
        },
        'VERIFICATION_REQUIRED': {
          userMessage: 'Account verification is required to complete this action.',
          action: 'Please complete your account verification.',
          severity: 'warning',
          retryable: false
        }
      },
      
      // Wallet errors
      wallet: {
        'WALLET_NOT_FOUND': {
          userMessage: 'Wallet not found.',
          action: 'Please create a wallet or check your account.',
          severity: 'error',
          retryable: false
        },
        'INSUFFICIENT_BALANCE': {
          userMessage: 'Insufficient balance to complete this transaction.',
          action: 'Please add funds to your wallet and try again.',
          severity: 'error',
          retryable: false
        },
        'INVALID_CURRENCY': {
          userMessage: 'Invalid currency selected.',
          action: 'Please select a valid currency and try again.',
          severity: 'error',
          retryable: false
        },
        'WALLET_CREATION_FAILED': {
          userMessage: 'Failed to create wallet.',
          action: 'Please try again. If the problem persists, contact support.',
          severity: 'error',
          retryable: true
        },
        'PRIVATE_KEY_ERROR': {
          userMessage: 'Wallet security error.',
          action: 'Please try again. If the problem persists, contact support.',
          severity: 'error',
          retryable: true
        }
      },
      
      // Exchange rate errors
      exchange: {
        'RATE_LIMIT_EXCEEDED': {
          userMessage: 'Exchange rate service is temporarily busy.',
          action: 'Please try again in a few moments.',
          severity: 'warning',
          retryable: true
        },
        'RATE_UNAVAILABLE': {
          userMessage: 'Exchange rates are temporarily unavailable.',
          action: 'Please try again in a few moments.',
          severity: 'warning',
          retryable: true
        },
        'INVALID_CURRENCY_PAIR': {
          userMessage: 'Currency conversion not available.',
          action: 'Please select different currencies and try again.',
          severity: 'error',
          retryable: false
        }
      },
      
      // Swap errors
      swap: {
        'SWAP_NOT_AVAILABLE': {
          userMessage: 'This currency swap is not currently available.',
          action: 'Please try a different currency pair.',
          severity: 'warning',
          retryable: false
        },
        'MINIMUM_AMOUNT': {
          userMessage: 'Amount is below the minimum swap limit.',
          action: 'Please enter a higher amount and try again.',
          severity: 'warning',
          retryable: false
        },
        'MAXIMUM_AMOUNT': {
          userMessage: 'Amount exceeds the maximum swap limit.',
          action: 'Please enter a lower amount and try again.',
          severity: 'warning',
          retryable: false
        },
        'SLIPPAGE_TOO_HIGH': {
          userMessage: 'Price has changed significantly. Please try again.',
          action: 'Please try again with current market prices.',
          severity: 'warning',
          retryable: true
        }
      },
      
      // Network errors
      network: {
        'ENOTFOUND': {
          userMessage: 'Network connection error.',
          action: 'Please check your internet connection and try again.',
          severity: 'error',
          retryable: true
        },
        'ECONNREFUSED': {
          userMessage: 'Service temporarily unavailable.',
          action: 'Please try again in a few moments.',
          severity: 'error',
          retryable: true
        },
        'ETIMEDOUT': {
          userMessage: 'Request timed out.',
          action: 'Please try again.',
          severity: 'warning',
          retryable: true
        },
        'ECONNRESET': {
          userMessage: 'Connection was reset.',
          action: 'Please try again.',
          severity: 'warning',
          retryable: true
        }
      },
      
      // Rate limiting errors
      rateLimit: {
        'TOO_MANY_REQUESTS': {
          userMessage: 'Too many requests. Please slow down.',
          action: 'Please wait a moment before trying again.',
          severity: 'warning',
          retryable: true
        },
        'RATE_LIMIT_EXCEEDED': {
          userMessage: 'Rate limit exceeded. Please try again later.',
          action: 'Please wait before making another request.',
          severity: 'warning',
          retryable: true
        }
      }
    };
    
    // Default error mapping
    this.defaultMapping = {
      userMessage: 'An unexpected error occurred.',
      action: 'Please try again. If the problem persists, contact support.',
      severity: 'error',
      retryable: true
    };
  }
  
  /**
   * Map technical error to user-friendly message
   */
  mapError(error, category = null) {
    try {
      const errorCode = this.extractErrorCode(error);
      const errorCategory = this.determineErrorCategory(error, category);
      
      // Try to find specific mapping
      const mapping = this.findMapping(errorCategory, errorCode, error.message);
      
      if (mapping) {
        return {
          ...mapping,
          originalError: error.message,
          errorCode,
          category: errorCategory,
          timestamp: new Date().toISOString()
        };
      }
      
      // Use default mapping
      return {
        ...this.defaultMapping,
        originalError: error.message,
        errorCode,
        category: errorCategory,
        timestamp: new Date().toISOString()
      };
      
    } catch (mappingError) {
      logger.error('Error in error mapping:', mappingError);
      return {
        ...this.defaultMapping,
        originalError: error.message,
        errorCode: 'MAPPING_ERROR',
        category: 'unknown',
        timestamp: new Date().toISOString()
      };
    }
  }
  
  /**
   * Extract error code from error object
   */
  extractErrorCode(error) {
    // PostgreSQL error codes
    if (error.code && typeof error.code === 'string' && error.code.match(/^\d+$/)) {
      return error.code;
    }
    
    // HTTP status codes
    if (error.status || error.statusCode) {
      return error.status || error.statusCode;
    }
    
    // System error codes
    if (error.code && typeof error.code === 'string') {
      return error.code;
    }
    
    // Error type or name
    if (error.name) {
      return error.name;
    }
    
    return 'UNKNOWN';
  }
  
  /**
   * Determine error category
   */
  determineErrorCategory(error, providedCategory) {
    if (providedCategory) {
      return providedCategory;
    }
    
    const message = error.message?.toLowerCase() || '';
    const code = error.code?.toString().toLowerCase() || '';
    
    // Database errors
    if (message.includes('database') || message.includes('connection') || 
        message.includes('query') || code.startsWith('23') || code.startsWith('42')) {
      return 'database';
    }
    
    // Blockchain errors
    if (message.includes('blockchain') || message.includes('transaction') || 
        message.includes('gas') || message.includes('nonce') || 
        message.includes('insufficient') || message.includes('network')) {
      return 'blockchain';
    }
    
    // Authentication errors
    if (message.includes('token') || message.includes('auth') || 
        message.includes('login') || message.includes('credential') ||
        message.includes('unauthorized') || message.includes('forbidden')) {
      return 'auth';
    }
    
    // Wallet errors
    if (message.includes('wallet') || message.includes('balance') || 
        message.includes('address') || message.includes('private key')) {
      return 'wallet';
    }
    
    // Exchange rate errors
    if (message.includes('rate') || message.includes('exchange') || 
        message.includes('currency') || message.includes('price')) {
      return 'exchange';
    }
    
    // Swap errors
    if (message.includes('swap') || message.includes('convert') || 
        message.includes('slippage') || message.includes('minimum')) {
      return 'swap';
    }
    
    // Network errors
    if (message.includes('timeout') || message.includes('connection') || 
        message.includes('network') || message.includes('econn')) {
      return 'network';
    }
    
    // Rate limiting errors
    if (message.includes('rate limit') || message.includes('too many') || 
        message.includes('throttle')) {
      return 'rateLimit';
    }
    
    return 'unknown';
  }
  
  /**
   * Find specific mapping for error
   */
  findMapping(category, errorCode, errorMessage) {
    const categoryMappings = this.errorMappings[category];
    if (!categoryMappings) {
      return null;
    }
    
    // Try exact code match first
    if (categoryMappings[errorCode]) {
      return categoryMappings[errorCode];
    }
    
    // Try partial message match
    const message = errorMessage?.toLowerCase() || '';
    for (const [code, mapping] of Object.entries(categoryMappings)) {
      if (code !== errorCode && message.includes(code.toLowerCase())) {
        return mapping;
      }
    }
    
    return null;
  }
  
  /**
   * Create standardized error response
   */
  createErrorResponse(error, category = null, statusCode = 500) {
    const mappedError = this.mapError(error, category);
    
    return {
      success: false,
      error: {
        message: mappedError.userMessage,
        action: mappedError.action,
        severity: mappedError.severity,
        retryable: mappedError.retryable,
        code: mappedError.errorCode,
        category: mappedError.category,
        timestamp: mappedError.timestamp
      },
      statusCode
    };
  }
  
  /**
   * Log error with context
   */
  logError(error, context = {}) {
    const mappedError = this.mapError(error, context.category);
    
    const logData = {
      originalError: error.message,
      mappedError: mappedError.userMessage,
      category: mappedError.category,
      code: mappedError.errorCode,
      severity: mappedError.severity,
      retryable: mappedError.retryable,
      context,
      timestamp: mappedError.timestamp
    };
    
    if (mappedError.severity === 'error') {
      logger.error('Mapped error:', logData);
    } else if (mappedError.severity === 'warning') {
      logger.warn('Mapped warning:', logData);
    } else {
      logger.info('Mapped info:', logData);
    }
    
    return logData;
  }
  
  /**
   * Get error statistics
   */
  getErrorStats() {
    // This would typically come from a database or metrics service
    return {
      totalErrors: 0,
      errorsByCategory: {},
      errorsBySeverity: {},
      retryableErrors: 0,
      lastUpdated: new Date().toISOString()
    };
  }
}

module.exports = new ErrorMappingService();
