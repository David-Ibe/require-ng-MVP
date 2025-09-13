const winston = require('winston');
const crypto = require('crypto');
const logger = require('../utils/logger');

/**
 * Secure Logging Service
 * Provides secure logging with sensitive data protection
 */
class SecureLoggingService {
  constructor() {
    this.sensitiveFields = [
      'password', 'privateKey', 'secret', 'token', 'key', 'auth',
      'creditCard', 'ssn', 'socialSecurity', 'bankAccount', 'routing',
      'pin', 'cvv', 'cvc', 'apiKey', 'accessToken', 'refreshToken',
      'mnemonic', 'seed', 'passphrase', 'encryptedData', 'signature'
    ];
    
    this.maskedValue = '[REDACTED]';
    
    // Create secure logger instance
    this.secureLogger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const sanitizedMeta = this.sanitizeLogData(meta);
          return JSON.stringify({
            timestamp,
            level,
            message,
            ...sanitizedMeta
          });
        })
      ),
      transports: [
        new winston.transports.File({ 
          filename: 'logs/secure.log',
          maxsize: 5242880, // 5MB
          maxFiles: 5
        }),
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        })
      ]
    });
  }

  /**
   * Log secure information
   */
  log(level, message, data = {}) {
    const sanitizedData = this.sanitizeLogData(data);
    this.secureLogger.log(level, message, sanitizedData);
  }

  /**
   * Log info level
   */
  info(message, data = {}) {
    this.log('info', message, data);
  }

  /**
   * Log warning level
   */
  warn(message, data = {}) {
    this.log('warn', message, data);
  }

  /**
   * Log error level
   */
  error(message, data = {}) {
    this.log('error', message, data);
  }

  /**
   * Log debug level
   */
  debug(message, data = {}) {
    this.log('debug', message, data);
  }

  /**
   * Log security events
   */
  security(event, data = {}) {
    const securityData = {
      event,
      timestamp: new Date().toISOString(),
      severity: this.getSecuritySeverity(event),
      ...data
    };
    
    this.log('warn', `SECURITY_EVENT: ${event}`, securityData);
  }

  /**
   * Log authentication events
   */
  auth(event, userId, data = {}) {
    const authData = {
      event,
      userId: this.hashUserId(userId),
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', `AUTH_EVENT: ${event}`, authData);
  }

  /**
   * Log transaction events
   */
  transaction(event, transactionId, data = {}) {
    const transactionData = {
      event,
      transactionId: this.hashTransactionId(transactionId),
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', `TRANSACTION_EVENT: ${event}`, transactionData);
  }

  /**
   * Log wallet events
   */
  wallet(event, walletId, data = {}) {
    const walletData = {
      event,
      walletId: this.hashWalletId(walletId),
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', `WALLET_EVENT: ${event}`, walletData);
  }

  /**
   * Log API requests
   */
  apiRequest(method, url, userId, data = {}) {
    const requestData = {
      method,
      url: this.sanitizeUrl(url),
      userId: this.hashUserId(userId),
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', 'API_REQUEST', requestData);
  }

  /**
   * Log API responses
   */
  apiResponse(method, url, statusCode, responseTime, data = {}) {
    const responseData = {
      method,
      url: this.sanitizeUrl(url),
      statusCode,
      responseTime,
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', 'API_RESPONSE', responseData);
  }

  /**
   * Log database operations
   */
  database(operation, table, data = {}) {
    const dbData = {
      operation,
      table,
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('debug', 'DATABASE_OPERATION', dbData);
  }

  /**
   * Log external service calls
   */
  externalService(service, operation, data = {}) {
    const serviceData = {
      service,
      operation,
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', 'EXTERNAL_SERVICE', serviceData);
  }

  /**
   * Sanitize log data to remove sensitive information
   */
  sanitizeLogData(data) {
    if (!data || typeof data !== 'object') {
      return data;
    }

    const sanitized = {};
    
    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      
      // Check if field contains sensitive information
      if (this.isSensitiveField(lowerKey)) {
        sanitized[key] = this.maskedValue;
      } else if (typeof value === 'object' && value !== null) {
        // Recursively sanitize nested objects
        sanitized[key] = this.sanitizeLogData(value);
      } else if (typeof value === 'string' && this.containsSensitiveData(value)) {
        // Check if string value contains sensitive data
        sanitized[key] = this.maskSensitiveString(value);
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }

  /**
   * Check if field name indicates sensitive data
   */
  isSensitiveField(fieldName) {
    return this.sensitiveFields.some(sensitiveField => 
      fieldName.includes(sensitiveField)
    );
  }

  /**
   * Check if string contains sensitive data patterns
   */
  containsSensitiveData(value) {
    const sensitivePatterns = [
      /^[0-9]{4}[-\s]?[0-9]{4}[-\s]?[0-9]{4}[-\s]?[0-9]{4}$/, // Credit card
      /^[0-9]{3}-[0-9]{2}-[0-9]{4}$/, // SSN
      /^[A-Za-z0-9+/]{40,}={0,2}$/, // Base64 encoded data
      /^0x[a-fA-F0-9]{64}$/, // Private key
      /^[A-Za-z0-9]{12,24}$/, // API keys
      /^[A-Za-z0-9+/]{32,}={0,2}$/ // Tokens
    ];
    
    return sensitivePatterns.some(pattern => pattern.test(value));
  }

  /**
   * Mask sensitive string data
   */
  maskSensitiveString(value) {
    if (value.length <= 8) {
      return this.maskedValue;
    }
    
    const start = value.substring(0, 4);
    const end = value.substring(value.length - 4);
    const middle = '*'.repeat(Math.min(value.length - 8, 8));
    
    return `${start}${middle}${end}`;
  }

  /**
   * Hash user ID for logging
   */
  hashUserId(userId) {
    if (!userId) return null;
    return crypto.createHash('sha256').update(userId.toString()).digest('hex').substring(0, 16);
  }

  /**
   * Hash transaction ID for logging
   */
  hashTransactionId(transactionId) {
    if (!transactionId) return null;
    return crypto.createHash('sha256').update(transactionId.toString()).digest('hex').substring(0, 16);
  }

  /**
   * Hash wallet ID for logging
   */
  hashWalletId(walletId) {
    if (!walletId) return null;
    return crypto.createHash('sha256').update(walletId.toString()).digest('hex').substring(0, 16);
  }

  /**
   * Sanitize URL for logging
   */
  sanitizeUrl(url) {
    if (!url) return url;
    
    try {
      const urlObj = new URL(url);
      // Remove query parameters that might contain sensitive data
      urlObj.search = '';
      return urlObj.toString();
    } catch (error) {
      return url;
    }
  }

  /**
   * Get security severity level
   */
  getSecuritySeverity(event) {
    const highSeverityEvents = [
      'UNAUTHORIZED_ACCESS', 'PRIVILEGE_ESCALATION', 'DATA_BREACH',
      'MALICIOUS_ACTIVITY', 'SUSPICIOUS_TRANSACTION', 'FRAUD_DETECTED'
    ];
    
    const mediumSeverityEvents = [
      'FAILED_LOGIN', 'ACCOUNT_LOCKOUT', 'SUSPICIOUS_ACTIVITY',
      'RATE_LIMIT_EXCEEDED', 'INVALID_TOKEN'
    ];
    
    if (highSeverityEvents.includes(event)) {
      return 'HIGH';
    } else if (mediumSeverityEvents.includes(event)) {
      return 'MEDIUM';
    } else {
      return 'LOW';
    }
  }

  /**
   * Create audit trail entry
   */
  audit(action, resource, userId, data = {}) {
    const auditData = {
      action,
      resource,
      userId: this.hashUserId(userId),
      timestamp: new Date().toISOString(),
      ip: data.ip || 'unknown',
      userAgent: data.userAgent || 'unknown',
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', 'AUDIT_TRAIL', auditData);
  }

  /**
   * Log performance metrics
   */
  performance(operation, duration, data = {}) {
    const perfData = {
      operation,
      duration,
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', 'PERFORMANCE', perfData);
  }

  /**
   * Log system health
   */
  health(component, status, data = {}) {
    const healthData = {
      component,
      status,
      timestamp: new Date().toISOString(),
      ...this.sanitizeLogData(data)
    };
    
    this.log('info', 'HEALTH_CHECK', healthData);
  }

  /**
   * Get logging statistics
   */
  getStats() {
    return {
      sensitiveFieldsCount: this.sensitiveFields.length,
      maskedValue: this.maskedValue,
      logLevel: this.secureLogger.level
    };
  }

  /**
   * Add custom sensitive field
   */
  addSensitiveField(fieldName) {
    if (!this.sensitiveFields.includes(fieldName.toLowerCase())) {
      this.sensitiveFields.push(fieldName.toLowerCase());
    }
  }

  /**
   * Remove sensitive field
   */
  removeSensitiveField(fieldName) {
    const index = this.sensitiveFields.indexOf(fieldName.toLowerCase());
    if (index > -1) {
      this.sensitiveFields.splice(index, 1);
    }
  }
}

module.exports = SecureLoggingService;
