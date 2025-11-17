const MonitoringService = require('../services/monitoringService');

/**
 * Monitoring Middleware
 * Tracks API requests, response times, and errors
 */
class MonitoringMiddleware {
  constructor() {
    this.monitoringService = new MonitoringService();
  }

  /**
   * Request monitoring middleware
   */
  requestMonitoring() {
    return (req, res, next) => {
      const startTime = Date.now();
      const originalSend = res.send;

      // Override res.send to capture response time
      res.send = function(data) {
        const responseTime = Date.now() - startTime;
        
        // Record API request
        this.monitoringService.recordApiRequest(
          req.method,
          req.originalUrl,
          res.statusCode,
          responseTime
        );

        // Call original send
        originalSend.call(this, data);
      }.bind(this);

      next();
    };
  }

  /**
   * Error monitoring middleware
   */
  errorMonitoring() {
    return (err, req, res, next) => {
      // Record error
      this.monitoringService.recordApiRequest(
        req.method,
        req.originalUrl,
        res.statusCode || 500,
        Date.now() - req.startTime
      );

      // Log error details
      this.monitoringService.secureLogger.error('API Error', {
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode || 500,
        error: err.message,
        stack: err.stack,
        userId: req.user?.id,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      next(err);
    };
  }

  /**
   * Database query monitoring middleware
   */
  databaseMonitoring() {
    return (req, res, next) => {
      const originalQuery = require('../config/supabase').supabaseAdmin.prototype.query;
      const monitoringService = this.monitoringService;

      require('../config/supabase').supabaseAdmin.prototype.query = function(builder) {
        const startTime = Date.now();
        
        return originalQuery.call(this, builder)
          .then(result => {
            const executionTime = Date.now() - startTime;
            monitoringService.recordDatabaseQuery(
              builder.toString(),
              executionTime,
              true
            );
            return result;
          })
          .catch(error => {
            const executionTime = Date.now() - startTime;
            monitoringService.recordDatabaseQuery(
              builder.toString(),
              executionTime,
              false
            );
            throw error;
          });
      };

      next();
    };
  }

  /**
   * Performance monitoring middleware
   */
  performanceMonitoring() {
    return (req, res, next) => {
      req.startTime = Date.now();
      
      // Monitor memory usage
      const initialMemory = process.memoryUsage();
      req.initialMemory = initialMemory;

      res.on('finish', () => {
        const finalMemory = process.memoryUsage();
        const memoryDelta = finalMemory.heapUsed - initialMemory.heapUsed;
        
        if (memoryDelta > 10 * 1024 * 1024) { // 10MB threshold
          this.monitoringService.secureLogger.warn('High memory usage detected', {
            method: req.method,
            url: req.originalUrl,
            memoryDelta: memoryDelta / 1024 / 1024 + ' MB',
            initialMemory: initialMemory.heapUsed / 1024 / 1024 + ' MB',
            finalMemory: finalMemory.heapUsed / 1024 / 1024 + ' MB'
          });
        }
      });

      next();
    };
  }

  /**
   * Security monitoring middleware
   */
  securityMonitoring() {
    return (req, res, next) => {
      // Monitor for suspicious activity
      const suspiciousPatterns = [
        /\.\.\//, // Directory traversal
        /<script/i, // XSS attempts
        /union.*select/i, // SQL injection
        /javascript:/i, // JavaScript injection
        /eval\(/i, // Code injection
        /exec\(/i, // Command injection
      ];

      const url = req.originalUrl;
      const body = JSON.stringify(req.body);
      const query = JSON.stringify(req.query);

      for (const pattern of suspiciousPatterns) {
        if (pattern.test(url) || pattern.test(body) || pattern.test(query)) {
          this.monitoringService.secureLogger.security('SUSPICIOUS_ACTIVITY', {
            method: req.method,
            url: req.originalUrl,
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            pattern: pattern.toString(),
            body: body.substring(0, 500), // Limit body size
            query: query.substring(0, 500) // Limit query size
          });

          // Block suspicious requests
          return res.status(403).json({
            success: false,
            message: 'Suspicious activity detected'
          });
        }
      }

      next();
    };
  }

  /**
   * Rate limiting monitoring middleware
   */
  rateLimitMonitoring() {
    return (req, res, next) => {
      const key = `${req.ip}_${req.originalUrl}`;
      const now = Date.now();
      const windowMs = 15 * 60 * 1000; // 15 minutes
      const maxRequests = 100; // Max requests per window

      // Simple in-memory rate limiting (use Redis in production)
      if (!this.rateLimitStore) {
        this.rateLimitStore = new Map();
      }

      const requests = this.rateLimitStore.get(key) || [];
      const validRequests = requests.filter(time => now - time < windowMs);

      if (validRequests.length >= maxRequests) {
        this.monitoringService.secureLogger.security('RATE_LIMIT_EXCEEDED', {
          ip: req.ip,
          url: req.originalUrl,
          requests: validRequests.length,
          windowMs
        });

        return res.status(429).json({
          success: false,
          message: 'Rate limit exceeded',
          retryAfter: Math.ceil(windowMs / 1000)
        });
      }

      validRequests.push(now);
      this.rateLimitStore.set(key, validRequests);

      next();
    };
  }

  /**
   * Business metrics monitoring middleware
   */
  businessMetricsMonitoring() {
    return (req, res, next) => {
      // Track business-specific metrics
      if (req.originalUrl.includes('/wallets/create')) {
        res.on('finish', () => {
          if (res.statusCode === 200) {
            this.monitoringService.metrics.set(
              'business.wallets.created',
              (this.monitoringService.metrics.get('business.wallets.created') || 0) + 1
            );
          }
        });
      }

      if (req.originalUrl.includes('/wallets/send')) {
        res.on('finish', () => {
          if (res.statusCode === 200) {
            this.monitoringService.metrics.set(
              'business.transactions.sent',
              (this.monitoringService.metrics.get('business.transactions.sent') || 0) + 1
            );
          }
        });
      }

      if (req.originalUrl.includes('/auth/register')) {
        res.on('finish', () => {
          if (res.statusCode === 201) {
            this.monitoringService.metrics.set(
              'business.users.registered',
              (this.monitoringService.metrics.get('business.users.registered') || 0) + 1
            );
          }
        });
      }

      next();
    };
  }

  /**
   * Get monitoring service instance
   */
  getMonitoringService() {
    return this.monitoringService;
  }
}

module.exports = MonitoringMiddleware;
