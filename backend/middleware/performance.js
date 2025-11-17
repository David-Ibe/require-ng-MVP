const PerformanceMonitoringService = require('../services/performanceMonitoringService');
const CachingService = require('../services/cachingService');

/**
 * Performance Middleware
 * Provides performance monitoring and optimization middleware
 */
class PerformanceMiddleware {
  constructor() {
    this.performanceMonitor = new PerformanceMonitoringService();
    this.cachingService = new CachingService();
  }

  /**
   * Performance monitoring middleware
   */
  performanceMonitoring() {
    return (req, res, next) => {
      this.performanceMonitor.trackApiRequest(req, res, next);
    };
  }

  /**
   * Response time middleware
   */
  responseTime() {
    return (req, res, next) => {
      const startTime = Date.now();
      
      const originalSend = res.send;
      res.send = function(body) {
        const responseTime = Date.now() - startTime;
        if (!res.headersSent) {
          res.set('X-Response-Time', `${responseTime}ms`);
        }
        
        // Log slow requests
        if (responseTime > 1000) { // 1 second
          console.warn(`Slow request: ${req.method} ${req.originalUrl} - ${responseTime}ms`);
        }
        
        return originalSend.call(this, body);
      };
      
      next();
    };
  }

  /**
   * Memory usage middleware
   */
  memoryUsage() {
    return (req, res, next) => {
      const startMemory = process.memoryUsage();
      
      res.on('finish', () => {
        const endMemory = process.memoryUsage();
        const memoryDelta = endMemory.heapUsed - startMemory.heapUsed;
        
        // Log high memory usage
        if (memoryDelta > 10 * 1024 * 1024) { // 10MB
          console.warn(`High memory usage: ${req.method} ${req.originalUrl} - ${(memoryDelta / 1024 / 1024).toFixed(2)}MB`);
        }
      });
      
      next();
    };
  }

  /**
   * Database query monitoring middleware
   */
  databaseMonitoring() {
    return (req, res, next) => {
      const { supabaseAdmin } = require('../config/supabase');
      
      // Skip monitoring if Supabase is not configured
      if (!supabaseAdmin) {
        return next();
      }
      
      // Only set up monitoring if supabaseAdmin has a query method
      if (supabaseAdmin && typeof supabaseAdmin.query === 'function') {
        const originalQuery = supabaseAdmin.prototype.query;
        const performanceMonitor = this.performanceMonitor;
        
        supabaseAdmin.prototype.query = function(builder) {
          const startTime = Date.now();
          
          return originalQuery.call(this, builder)
            .then(result => {
              const executionTime = Date.now() - startTime;
              performanceMonitor.trackDatabaseQuery(
                builder.toString(),
                executionTime,
                true
              );
              return result;
            })
            .catch(error => {
              const executionTime = Date.now() - startTime;
              performanceMonitor.trackDatabaseQuery(
                builder.toString(),
                executionTime,
                false
              );
              throw error;
            });
        };
      }
      
      next();
    };
  }

  /**
   * Caching middleware
   */
  cacheMiddleware(ttl = 300, keyGenerator = null) {
    return async (req, res, next) => {
      try {
        // Generate cache key
        const cacheKey = keyGenerator 
          ? keyGenerator(req)
          : `cache:${req.method}:${req.originalUrl}:${JSON.stringify(req.query)}`;
        
        // Try to get from cache
        const cachedResponse = await this.cachingService.get(cacheKey);
        
        if (cachedResponse) {
          res.set('X-Cache', 'HIT');
          return res.json(cachedResponse);
        }
        
        // Store original res.json
        const originalJson = res.json.bind(res);
        
        // Override res.json to cache response
        res.json = function(data) {
          // Cache the response
          this.cachingService.set(cacheKey, data, ttl).catch(error => {
            console.error('Cache set error:', error);
          });
          
          res.set('X-Cache', 'MISS');
          return originalJson(data);
        }.bind(this);
        
        next();
        
      } catch (error) {
        console.error('Cache middleware error:', error);
        next();
      }
    };
  }

  /**
   * User-specific caching middleware
   */
  userCacheMiddleware(ttl = 300) {
    return this.cacheMiddleware(ttl, (req) => {
      const userId = req.user?.id || 'anonymous';
      return `user_cache:${userId}:${req.method}:${req.originalUrl}:${JSON.stringify(req.query)}`;
    });
  }

  /**
   * Compression middleware
   */
  compression() {
    const compression = require('compression');
    
    return compression({
      filter: (req, res) => {
        // Don't compress if the request is for a small file
        if (req.headers['x-no-compression']) {
          return false;
        }
        
        // Use compression for all other requests
        return compression.filter(req, res);
      },
      level: 6, // Compression level (1-9)
      threshold: 1024, // Only compress responses larger than 1KB
      memLevel: 8, // Memory level for compression
      chunkSize: 16 * 1024, // Chunk size
      windowBits: 15, // Window bits
      strategy: require('zlib').constants.Z_DEFAULT_STRATEGY
    });
  }

  /**
   * Request size limiting middleware
   */
  requestSizeLimit(maxSize = '10mb') {
    return (req, res, next) => {
      const contentLength = parseInt(req.headers['content-length'] || '0');
      const maxSizeBytes = this.parseSize(maxSize);
      
      if (contentLength > maxSizeBytes) {
        return res.status(413).json({
          success: false,
          message: 'Request entity too large',
          maxSize: maxSize
        });
      }
      
      next();
    };
  }

  /**
   * Parse size string to bytes
   */
  parseSize(size) {
    const units = {
      'b': 1,
      'kb': 1024,
      'mb': 1024 * 1024,
      'gb': 1024 * 1024 * 1024
    };
    
    const match = size.toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/);
    if (!match) {
      return 1024 * 1024; // Default to 1MB
    }
    
    const value = parseFloat(match[1]);
    const unit = match[2] || 'b';
    
    return value * (units[unit] || 1);
  }

  /**
   * Connection pooling middleware
   */
  connectionPooling() {
    return (req, res, next) => {
      // Set connection timeout
      req.setTimeout(30000); // 30 seconds
      res.setTimeout(30000); // 30 seconds
      
      // Handle connection errors
      req.on('error', (error) => {
        console.error('Request error:', error);
      });
      
      res.on('error', (error) => {
        console.error('Response error:', error);
      });
      
      next();
    };
  }

  /**
   * Static file optimization middleware
   */
  staticOptimization() {
    const express = require('express');
    
    return express.static('public', {
      maxAge: '1d', // Cache static files for 1 day
      etag: true, // Enable ETags
      lastModified: true, // Enable Last-Modified headers
      setHeaders: (res, path) => {
        // Set appropriate headers for different file types
        if (path.endsWith('.js')) {
          res.setHeader('Content-Type', 'application/javascript');
          res.setHeader('Cache-Control', 'public, max-age=86400'); // 1 day
        } else if (path.endsWith('.css')) {
          res.setHeader('Content-Type', 'text/css');
          res.setHeader('Cache-Control', 'public, max-age=86400'); // 1 day
        } else if (path.endsWith('.png') || path.endsWith('.jpg') || path.endsWith('.jpeg')) {
          res.setHeader('Cache-Control', 'public, max-age=2592000'); // 30 days
        }
      }
    });
  }

  /**
   * API rate limiting middleware
   */
  apiRateLimit(windowMs = 900000, maxRequests = 100) {
    const rateLimit = require('express-rate-limit');
    
    return rateLimit({
      windowMs,
      max: maxRequests,
      message: {
        success: false,
        message: 'Too many requests from this IP, please try again later.',
        retryAfter: Math.ceil(windowMs / 1000)
      },
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) => {
        res.status(429).json({
          success: false,
          message: 'Too many requests from this IP, please try again later.',
          retryAfter: Math.ceil(windowMs / 1000)
        });
      }
    });
  }

  /**
   * User-specific rate limiting middleware
   */
  userRateLimit(windowMs = 900000, maxRequests = 1000) {
    const rateLimit = require('express-rate-limit');
    
    return rateLimit({
      windowMs,
      max: maxRequests,
      keyGenerator: (req) => {
        return req.user?.id || req.ip;
      },
      message: {
        success: false,
        message: 'Too many requests, please try again later.',
        retryAfter: Math.ceil(windowMs / 1000)
      },
      standardHeaders: true,
      legacyHeaders: false
    });
  }

  /**
   * Database connection optimization middleware
   */
  databaseOptimization() {
    return (req, res, next) => {
      // Set database connection timeout
      req.dbTimeout = setTimeout(() => {
        console.warn('Database query timeout for request:', req.originalUrl);
      }, 10000); // 10 seconds
      
      res.on('finish', () => {
        if (req.dbTimeout) {
          clearTimeout(req.dbTimeout);
        }
      });
      
      next();
    };
  }

  /**
   * Memory optimization middleware
   */
  memoryOptimization() {
    return (req, res, next) => {
      // Force garbage collection if available
      if (global.gc && process.memoryUsage().heapUsed > 100 * 1024 * 1024) { // 100MB
        global.gc();
      }
      
      next();
    };
  }

  /**
   * Get performance monitoring service
   */
  getPerformanceMonitor() {
    return this.performanceMonitor;
  }

  /**
   * Get caching service
   */
  getCachingService() {
    return this.cachingService;
  }
}

module.exports = PerformanceMiddleware;
