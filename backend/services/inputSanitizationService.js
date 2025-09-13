const validator = require('validator');
const DOMPurify = require('isomorphic-dompurify');
const logger = require('../utils/logger');

/**
 * Input Sanitization Service
 * Provides comprehensive input validation and sanitization
 */
class InputSanitizationService {
  constructor() {
    this.sanitizationRules = {
      email: {
        validate: (value) => validator.isEmail(value),
        sanitize: (value) => validator.normalizeEmail(value) || value,
        error: 'Invalid email format'
      },
      phone: {
        validate: (value) => validator.isMobilePhone(value, 'any'),
        sanitize: (value) => validator.escape(value.replace(/[^\d+\-\(\)\s]/g, '')),
        error: 'Invalid phone number format'
      },
      address: {
        validate: (value) => this.isValidCryptoAddress(value),
        sanitize: (value) => validator.escape(value.trim()),
        error: 'Invalid cryptocurrency address'
      },
      amount: {
        validate: (value) => validator.isDecimal(value.toString()) && parseFloat(value) > 0,
        sanitize: (value) => parseFloat(value).toFixed(8),
        error: 'Invalid amount format'
      },
      currency: {
        validate: (value) => this.isValidCurrency(value),
        sanitize: (value) => value.toUpperCase().trim(),
        error: 'Invalid currency code'
      },
      text: {
        validate: (value) => typeof value === 'string' && value.length > 0,
        sanitize: (value) => DOMPurify.sanitize(validator.escape(value.trim())),
        error: 'Invalid text input'
      },
      alphanumeric: {
        validate: (value) => validator.isAlphanumeric(value),
        sanitize: (value) => validator.escape(value.trim()),
        error: 'Input must contain only letters and numbers'
      },
      numeric: {
        validate: (value) => validator.isNumeric(value.toString()),
        sanitize: (value) => validator.escape(value.toString().trim()),
        error: 'Input must be numeric'
      },
      url: {
        validate: (value) => validator.isURL(value),
        sanitize: (value) => validator.escape(value.trim()),
        error: 'Invalid URL format'
      },
      uuid: {
        validate: (value) => validator.isUUID(value),
        sanitize: (value) => validator.escape(value.trim()),
        error: 'Invalid UUID format'
      }
    };
  }

  /**
   * Sanitize input based on type
   */
  sanitizeInput(value, type, options = {}) {
    try {
      if (value === null || value === undefined) {
        return options.allowNull ? null : '';
      }

      const rule = this.sanitizationRules[type];
      if (!rule) {
        throw new Error(`Unknown sanitization type: ${type}`);
      }

      // Validate first
      if (!rule.validate(value)) {
        throw new Error(rule.error);
      }

      // Sanitize
      const sanitized = rule.sanitize(value);
      
      // Additional length validation
      if (options.maxLength && sanitized.length > options.maxLength) {
        throw new Error(`Input exceeds maximum length of ${options.maxLength}`);
      }

      if (options.minLength && sanitized.length < options.minLength) {
        throw new Error(`Input below minimum length of ${options.minLength}`);
      }

      return sanitized;

    } catch (error) {
      logger.error('Input sanitization failed:', { value, type, error: error.message });
      throw new Error(`Input validation failed: ${error.message}`);
    }
  }

  /**
   * Sanitize object with multiple fields
   */
  sanitizeObject(obj, schema) {
    const sanitized = {};
    const errors = [];

    for (const [field, config] of Object.entries(schema)) {
      try {
        const value = obj[field];
        const sanitizedValue = this.sanitizeInput(value, config.type, config.options);
        sanitized[field] = sanitizedValue;
      } catch (error) {
        errors.push({ field, error: error.message });
      }
    }

    if (errors.length > 0) {
      throw new Error(`Validation errors: ${JSON.stringify(errors)}`);
    }

    return sanitized;
  }

  /**
   * Validate and sanitize wallet creation request
   */
  sanitizeWalletCreationRequest(body) {
    const schema = {
      cryptoType: {
        type: 'currency',
        options: { maxLength: 20, minLength: 2 }
      }
    };

    return this.sanitizeObject(body, schema);
  }

  /**
   * Validate and sanitize transaction request
   */
  sanitizeTransactionRequest(body) {
    const schema = {
      amount: {
        type: 'amount',
        options: { maxLength: 20 }
      },
      currency: {
        type: 'currency',
        options: { maxLength: 20, minLength: 2 }
      },
      recipientAddress: {
        type: 'address',
        options: { maxLength: 100 }
      },
      memo: {
        type: 'text',
        options: { maxLength: 500, allowNull: true }
      }
    };

    return this.sanitizeObject(body, schema);
  }

  /**
   * Validate and sanitize user registration request
   */
  sanitizeUserRegistrationRequest(body) {
    const schema = {
      email: {
        type: 'email',
        options: { maxLength: 255 }
      },
      password: {
        type: 'text',
        options: { minLength: 8, maxLength: 128 }
      },
      firstName: {
        type: 'text',
        options: { maxLength: 50, minLength: 1 }
      },
      lastName: {
        type: 'text',
        options: { maxLength: 50, minLength: 1 }
      },
      phone: {
        type: 'phone',
        options: { maxLength: 20, allowNull: true }
      }
    };

    return this.sanitizeObject(body, schema);
  }

  /**
   * Validate and sanitize login request
   */
  sanitizeLoginRequest(body) {
    const schema = {
      email: {
        type: 'email',
        options: { maxLength: 255 }
      },
      password: {
        type: 'text',
        options: { maxLength: 128 }
      }
    };

    return this.sanitizeObject(body, schema);
  }

  /**
   * Validate and sanitize swap request
   */
  sanitizeSwapRequest(body) {
    const schema = {
      fromCurrency: {
        type: 'currency',
        options: { maxLength: 20, minLength: 2 }
      },
      toCurrency: {
        type: 'currency',
        options: { maxLength: 20, minLength: 2 }
      },
      amount: {
        type: 'amount',
        options: { maxLength: 20 }
      }
    };

    return this.sanitizeObject(body, schema);
  }

  /**
   * Validate and sanitize payment request
   */
  sanitizePaymentRequest(body) {
    const schema = {
      amount: {
        type: 'amount',
        options: { maxLength: 20 }
      },
      currency: {
        type: 'currency',
        options: { maxLength: 10, minLength: 2 }
      },
      paymentMethod: {
        type: 'text',
        options: { maxLength: 50 }
      },
      paymentReference: {
        type: 'alphanumeric',
        options: { maxLength: 100 }
      }
    };

    return this.sanitizeObject(body, schema);
  }

  /**
   * Check if crypto address is valid
   */
  isValidCryptoAddress(address) {
    if (!address || typeof address !== 'string') {
      return false;
    }

    const trimmed = address.trim();
    
    // Basic length and character validation
    if (trimmed.length < 20 || trimmed.length > 100) {
      return false;
    }

    // Check for common crypto address patterns
    const patterns = [
      /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/, // Bitcoin Legacy
      /^bc1[a-z0-9]{39,59}$/, // Bitcoin Bech32
      /^0x[a-fA-F0-9]{40}$/, // Ethereum
      /^T[A-Za-z1-9]{33}$/, // TRON
      /^[G][A-Z2-7]{55}$/, // Stellar
      /^r[a-km-zA-HJ-NP-Z1-9]{25,34}$/, // Ripple
      /^[1-9A-HJ-NP-Za-km-z]{32,44}$/ // Solana
    ];

    return patterns.some(pattern => pattern.test(trimmed));
  }

  /**
   * Check if currency code is valid
   */
  isValidCurrency(currency) {
    if (!currency || typeof currency !== 'string') {
      return false;
    }

    const validCurrencies = [
      'BTC', 'ETH', 'TRX', 'BNB', 'USDC', 'USDT', 'XLM', 'XRP', 'SOL', 'ADA', 'DOT',
      'LTC', 'BCH', 'EOS', 'MATIC', 'ARB', 'OP', 'BASE', 'LINEA', 'AVAX', 'CELO',
      'ZKSYNC', 'MANTLE', 'OPBNB', 'SCROLL', 'SEI', 'SWELLCHAIN', 'UNICHAIN',
      'USDC-ETH', 'USDC-BSC', 'USDC-TRON', 'USDC-BTC', 'USDC-POLYGON', 'USDC-ARBITRUM',
      'USDC-OPTIMISM', 'USDC-BASE', 'USDC-AVALANCHE', 'USDT-ETH', 'USDT-BSC',
      'USDT-TRON', 'USDT-POLYGON', 'USDT-ARBITRUM', 'USDT-OPTIMISM', 'USDT-BASE',
      'USDT-AVALANCHE', 'NGN', 'USD', 'GBP', 'EUR', 'CAD', 'AUD'
    ];

    return validCurrencies.includes(currency.toUpperCase());
  }

  /**
   * Sanitize SQL query parameters
   */
  sanitizeSQLParams(params) {
    const sanitized = {};
    
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === 'string') {
        // Remove SQL injection patterns
        sanitized[key] = value
          .replace(/[';-]/g, '')
          .replace(/union/gi, '')
          .replace(/select/gi, '')
          .replace(/insert/gi, '')
          .replace(/update/gi, '')
          .replace(/delete/gi, '')
          .replace(/drop/gi, '')
          .replace(/create/gi, '')
          .replace(/alter/gi, '');
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }

  /**
   * Sanitize file upload
   */
  sanitizeFileUpload(file) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    
    if (!allowedTypes.includes(file.mimetype)) {
      throw new Error('Invalid file type');
    }
    
    if (file.size > maxSize) {
      throw new Error('File size too large');
    }
    
    // Sanitize filename
    const sanitizedFilename = file.originalname
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .replace(/_{2,}/g, '_');
    
    return {
      ...file,
      originalname: sanitizedFilename
    };
  }

  /**
   * Sanitize JSON input
   */
  sanitizeJSON(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      return this.sanitizeObject(parsed, {});
    } catch (error) {
      throw new Error('Invalid JSON format');
    }
  }

  /**
   * Remove XSS patterns
   */
  removeXSS(input) {
    if (typeof input !== 'string') {
      return input;
    }
    
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
      .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '');
  }

  /**
   * Validate password strength
   */
  validatePasswordStrength(password) {
    const errors = [];
    
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get sanitization statistics
   */
  getStats() {
    return {
      rulesCount: Object.keys(this.sanitizationRules).length,
      supportedTypes: Object.keys(this.sanitizationRules)
    };
  }
}

module.exports = InputSanitizationService;
