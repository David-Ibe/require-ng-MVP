const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const sharp = require('sharp');
const crypto = require('crypto');
const logger = require('../utils/logger');

/**
 * KYC Verification Middleware System
 * Comprehensive identity verification for wallet operations
 */

class KYCMiddleware {
  constructor() {
    this.kycLevels = {
      NONE: 'none',
      PENDING: 'pending', 
      VERIFIED: 'verified',
      REJECTED: 'rejected',
      SUSPENDED: 'suspended'
    };
    
    this.verificationTypes = {
      BASIC: 'basic',      // Email + Phone
      ENHANCED: 'enhanced', // ID Document
      FULL: 'full'         // Full KYC with biometrics
    };
  }

  /**
   * Basic Authentication Middleware
   * Verifies JWT token and attaches user to request
   */
  authenticateToken() {
    return (req, res, next) => {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];

      if (!token) {
        return res.status(401).json({ 
          error: 'Access token required',
          code: 'MISSING_TOKEN'
        });
      }

      jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
          return res.status(403).json({ 
            error: 'Invalid or expired token',
            code: 'INVALID_TOKEN'
          });
        }
        req.user = user;
        next();
      });
    };
  }

  /**
   * KYC Status Verification Middleware
   * Checks if user has completed required KYC level
   */
  requireKYC(level = 'basic') {
    return async (req, res, next) => {
      try {
        if (!req.user) {
          return res.status(401).json({ 
            error: 'Authentication required',
            code: 'AUTH_REQUIRED'
          });
        }

        // Fetch latest user KYC status from database
        const { supabaseAdmin } = require('../config/supabase');
        
        if (!supabaseAdmin) {
          return res.status(503).json({
            success: false,
            error: 'Database not configured'
          });
        }

        const { data: user } = await supabaseAdmin
          .from('users')
          .select('kyc_status, kyc_level, kyc_verified_at')
          .eq('id', req.user.id)
          .single();

        if (!user) {
          return res.status(404).json({ 
            error: 'User not found',
            code: 'USER_NOT_FOUND'
          });
        }

        // Check KYC status
        if (user.kyc_status === this.kycLevels.NONE) {
          return res.status(403).json({
            error: 'KYC verification required',
            code: 'KYC_REQUIRED',
            kyc_status: user.kyc_status,
            message: 'Please complete identity verification to access this feature',
            verification_url: '/kyc/verify'
          });
        }

        if (user.kyc_status === this.kycLevels.PENDING) {
          return res.status(403).json({
            error: 'KYC verification pending',
            code: 'KYC_PENDING',
            kyc_status: user.kyc_status,
            message: 'Your verification is being reviewed. Please wait for approval.',
            estimated_time: '1-3 business days'
          });
        }

        if (user.kyc_status === this.kycLevels.REJECTED) {
          return res.status(403).json({
            error: 'KYC verification rejected',
            code: 'KYC_REJECTED',
            kyc_status: user.kyc_status,
            message: 'Your verification was rejected. Please resubmit with valid documents.',
            resubmission_url: '/kyc/resubmit'
          });
        }

        if (user.kyc_status === this.kycLevels.SUSPENDED) {
          return res.status(403).json({
            error: 'Account suspended',
            code: 'ACCOUNT_SUSPENDED',
            kyc_status: user.kyc_status,
            message: 'Your account has been suspended. Please contact support.',
            support_url: '/support'
          });
        }

        // Check KYC level requirements
        const requiredLevel = this.verificationTypes[level.toUpperCase()];
        const userLevel = user.kyc_level;

        if (this.getKYCLevelPriority(userLevel) < this.getKYCLevelPriority(requiredLevel)) {
          return res.status(403).json({
            error: 'Higher KYC level required',
            code: 'KYC_LEVEL_INSUFFICIENT',
            required_level: requiredLevel,
            current_level: userLevel,
            message: `This feature requires ${requiredLevel} verification level`
          });
        }

        // Attach KYC info to request
        req.user.kyc_status = user.kyc_status;
        req.user.kyc_level = user.kyc_level;
        req.user.kyc_verified_at = user.kyc_verified_at;

        next();
      } catch (error) {
        logger.error('KYC middleware error:', error);
        res.status(500).json({ 
          error: 'Internal server error',
          code: 'KYC_MIDDLEWARE_ERROR'
        });
      }
    };
  }

  /**
   * Transaction Limit Middleware
   * Enforces transaction limits based on KYC level
   */
  enforceTransactionLimits() {
    return (req, res, next) => {
      const limits = {
        [this.verificationTypes.BASIC]: {
          daily_limit: 1000, // $1000 USD
          monthly_limit: 5000 // $5000 USD
        },
        [this.verificationTypes.ENHANCED]: {
          daily_limit: 10000, // $10,000 USD
          monthly_limit: 50000 // $50,000 USD
        },
        [this.verificationTypes.FULL]: {
          daily_limit: 100000, // $100,000 USD
          monthly_limit: 1000000 // $1,000,000 USD
        }
      };

      const userLevel = req.user.kyc_level || this.verificationTypes.BASIC;
      const userLimits = limits[userLevel];

      req.transactionLimits = userLimits;
      next();
    };
  }

  /**
   * Rate Limiting for KYC Operations
   */
  getKYCRateLimit() {
    return rateLimit({
      windowMs: 3 * 60 * 1000, // 3 minutes
      max: 3, // 3 KYC submissions per window
      message: {
        error: 'Too many verification attempts',
        code: 'KYC_RATE_LIMIT_EXCEEDED',
        message: 'Please wait 3 minutes before submitting another verification',
        retry_after: 180 // seconds
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
  }

  /**
   * Document Upload Middleware
   */
  getDocumentUpload() {
    return multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
        files: 3 // Maximum 3 files per request
      },
      fileFilter: (req, file, cb) => {
        // Allow only image files
        if (file.mimetype.startsWith('image/')) {
          cb(null, true);
        } else {
          cb(new Error('Only image files are allowed for KYC documents'), false);
        }
      }
    });
  }

  /**
   * Document Processing Middleware
   */
  async processDocument(req, res, next) {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          error: 'No documents provided',
          code: 'NO_DOCUMENTS'
        });
      }

      const processedFiles = [];

      for (const file of req.files) {
        // Generate unique filename
        const filename = `${crypto.randomUUID()}.jpg`;
        
        // Process image with sharp
        const processedBuffer = await sharp(file.buffer)
          .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 85 })
          .toBuffer();

        processedFiles.push({
          originalName: file.originalname,
          filename: filename,
          buffer: processedBuffer,
          size: processedBuffer.length,
          mimetype: 'image/jpeg'
        });
      }

      req.processedDocuments = processedFiles;
      next();
    } catch (error) {
      logger.error('Document processing error:', error);
      res.status(500).json({
        error: 'Failed to process documents',
        code: 'DOCUMENT_PROCESSING_ERROR'
      });
    }
  }

  /**
   * Helper method to get KYC level priority
   */
  getKYCLevelPriority(level) {
    const priorities = {
      [this.verificationTypes.BASIC]: 1,
      [this.verificationTypes.ENHANCED]: 2,
      [this.verificationTypes.FULL]: 3
    };
    return priorities[level] || 0;
  }

  /**
   * Bypass KYC for development/testing
   */
  bypassKYC() {
    return (req, res, next) => {
      if (process.env.BYPASS_KYC === 'true') {
        req.user = req.user || { id: 1 };
        req.user.kyc_status = this.kycLevels.VERIFIED;
        req.user.kyc_level = this.verificationTypes.FULL;
        logger.warn('⚠️ KYC bypassed for development');
      }
      next();
    };
  }

  /**
   * Audit Logging Middleware
   */
  auditKYCAction(action) {
    return (req, res, next) => {
      const originalSend = res.send;
      
      res.send = function(data) {
        // Log KYC action
        logger.info(`KYC Action: ${action}`, {
          user_id: req.user?.id,
          action: action,
          timestamp: new Date().toISOString(),
          ip: req.ip,
          user_agent: req.get('User-Agent')
        });
        
        originalSend.call(this, data);
      };
      
      next();
    };
  }
}

// Export singleton instance
module.exports = new KYCMiddleware();
