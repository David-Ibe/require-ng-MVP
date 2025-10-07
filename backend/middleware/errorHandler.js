const errorMappingService = require('../services/errorMappingService');
const logger = require('../utils/logger');

/**
 * Enhanced Error Handling Middleware
 * Provides user-friendly error responses with proper mapping
 */
class ErrorHandlerMiddleware {
  constructor() {
    this.isDevelopment = process.env.NODE_ENV === 'development';
  }
  
  /**
   * Main error handling middleware
   */
  handleError() {
    return (error, req, res, next) => {
      try {
        // Determine error category based on request context
        const category = this.determineErrorCategory(req, error);
        
        // Map error to user-friendly message
        const mappedError = errorMappingService.mapError(error, category);
        
        // Log the error
        errorMappingService.logError(error, {
          method: req.method,
          url: req.url,
          userAgent: req.get('User-Agent'),
          ip: req.ip,
          userId: req.user?.id,
          category
        });
        
        // Determine appropriate status code
        const statusCode = this.determineStatusCode(error, mappedError);
        
        // Create error response
        const errorResponse = {
          success: false,
          error: {
            message: mappedError.userMessage,
            action: mappedError.action,
            severity: mappedError.severity,
            retryable: mappedError.retryable,
            code: mappedError.errorCode,
            timestamp: mappedError.timestamp
          }
        };
        
        // Add development details in development mode
        if (this.isDevelopment) {
          errorResponse.error.development = {
            originalError: error.message,
            stack: error.stack,
            category: mappedError.category
          };
        }
        
        // Send error response
        res.status(statusCode).json(errorResponse);
        
      } catch (mappingError) {
        // Fallback error handling if mapping fails
        logger.error('Error in error handler:', mappingError);
        
        res.status(500).json({
          success: false,
          error: {
            message: 'An unexpected error occurred',
            action: 'Please try again. If the problem persists, contact support.',
            severity: 'error',
            retryable: true,
            code: 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
          }
        });
      }
    };
  }
  
  /**
   * Determine error category based on request context
   */
  determineErrorCategory(req, error) {
    const path = req.path;
    const method = req.method;
    
    // API endpoint-based categorization
    if (path.includes('/auth/')) {
      return 'auth';
    }
    
    if (path.includes('/wallets/') || path.includes('/wallet')) {
      return 'wallet';
    }
    
    if (path.includes('/crypto/') || path.includes('/swap/')) {
      return 'blockchain';
    }
    
    if (path.includes('/exchange-rates/')) {
      return 'exchange';
    }
    
    if (path.includes('/swap/')) {
      return 'swap';
    }
    
    if (path.includes('/transactions/')) {
      return 'blockchain';
    }
    
    // Method-based categorization
    if (method === 'POST' && (path.includes('/send') || path.includes('/transfer'))) {
      return 'blockchain';
    }
    
    if (method === 'GET' && path.includes('/balance')) {
      return 'wallet';
    }
    
    // Error message-based categorization
    const message = error.message?.toLowerCase() || '';
    
    if (message.includes('rate limit') || message.includes('too many')) {
      return 'rateLimit';
    }
    
    if (message.includes('timeout') || message.includes('connection')) {
      return 'network';
    }
    
    if (message.includes('database') || message.includes('query')) {
      return 'database';
    }
    
    return null; // Let the error mapping service determine
  }
  
  /**
   * Determine appropriate HTTP status code
   */
  determineStatusCode(error, mappedError) {
    // Use existing status code if available
    if (error.status || error.statusCode) {
      return error.status || error.statusCode;
    }
    
    // Map error severity to status codes
    switch (mappedError.severity) {
      case 'error':
        if (mappedError.category === 'auth') {
          return 401;
        }
        if (mappedError.category === 'wallet' && mappedError.errorCode === 'INSUFFICIENT_BALANCE') {
          return 400;
        }
        if (mappedError.category === 'blockchain' && mappedError.errorCode === 'INSUFFICIENT_FUNDS') {
          return 400;
        }
        return 500;
        
      case 'warning':
        if (mappedError.category === 'rateLimit') {
          return 429;
        }
        if (mappedError.category === 'exchange' && mappedError.errorCode === 'RATE_LIMIT_EXCEEDED') {
          return 429;
        }
        return 400;
        
      default:
        return 500;
    }
  }
  
  /**
   * Handle 404 errors
   */
  handleNotFound() {
    return (req, res) => {
      const errorResponse = {
        success: false,
        error: {
          message: 'The requested resource was not found',
          action: 'Please check the URL and try again',
          severity: 'error',
          retryable: false,
          code: 'NOT_FOUND',
          timestamp: new Date().toISOString()
        }
      };
      
      res.status(404).json(errorResponse);
    };
  }
  
  /**
   * Handle validation errors
   */
  handleValidationError() {
    return (error, req, res, next) => {
      if (error.name === 'ValidationError' || error.type === 'validation') {
        const validationErrors = this.formatValidationErrors(error);
        
        const errorResponse = {
          success: false,
          error: {
            message: 'Validation failed',
            action: 'Please check your input and try again',
            severity: 'warning',
            retryable: false,
            code: 'VALIDATION_ERROR',
            details: validationErrors,
            timestamp: new Date().toISOString()
          }
        };
        
        return res.status(400).json(errorResponse);
      }
      
      next(error);
    };
  }
  
  /**
   * Format validation errors
   */
  formatValidationErrors(error) {
    if (error.details) {
      return error.details.map(detail => ({
        field: detail.path?.join('.') || 'unknown',
        message: detail.message,
        value: detail.value
      }));
    }
    
    if (error.errors) {
      return Object.keys(error.errors).map(field => ({
        field,
        message: error.errors[field].message,
        value: error.errors[field].value
      }));
    }
    
    return [{ field: 'unknown', message: error.message }];
  }
  
  /**
   * Handle async errors
   */
  asyncHandler(fn) {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }
  
  /**
   * Create custom error
   */
  createError(message, statusCode = 500, category = null, code = null) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.category = category;
    error.code = code;
    return error;
  }
  
  /**
   * Handle specific error types
   */
  handleSpecificErrors() {
    return (error, req, res, next) => {
      // Handle JWT errors
      if (error.name === 'JsonWebTokenError') {
        const mappedError = errorMappingService.mapError(error, 'auth');
        return res.status(401).json({
          success: false,
          error: {
            message: 'Invalid authentication token',
            action: 'Please log in again',
            severity: 'error',
            retryable: false,
            code: 'INVALID_TOKEN',
            timestamp: new Date().toISOString()
          }
        });
      }
      
      // Handle JWT expiration
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Your session has expired',
            action: 'Please log in again',
            severity: 'error',
            retryable: false,
            code: 'TOKEN_EXPIRED',
            timestamp: new Date().toISOString()
          }
        });
      }
      
      // Handle multer errors (file upload)
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          error: {
            message: 'File size too large',
            action: 'Please upload a smaller file',
            severity: 'warning',
            retryable: false,
            code: 'FILE_TOO_LARGE',
            timestamp: new Date().toISOString()
          }
        });
      }
      
      next(error);
    };
  }
}

module.exports = new ErrorHandlerMiddleware();