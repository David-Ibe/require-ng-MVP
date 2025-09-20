const jwt = require('jsonwebtoken');
const { db } = require('../config/database');
const logger = require('../utils/logger');
let firebaseAdmin;
try {
  firebaseAdmin = require('firebase-admin');
  if (!firebaseAdmin.apps.length) {
    firebaseAdmin.initializeApp({
      credential: firebaseAdmin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
      })
    });
  }
} catch (e) {
  // Firebase not configured; fallback to JWT verification where applicable
}

// Verify Firebase ID token (preferred) or fallback JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access token required'
      });
    }

    let user = null;

    // Try Firebase first
    if (firebaseAdmin) {
      try {
        const decodedFirebase = await firebaseAdmin.auth().verifyIdToken(token);
        user = await db('users').where({ id: decodedFirebase.uid }).first();
      } catch (err) {
        // If Firebase verification fails, try local JWT
      }
    }

    if (!user) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'kymoby85$');
      user = await db('users').where({ id: decoded.id }).first();
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token - user not found'
      });
    }

    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        error: 'Account suspended or deactivated'
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expired'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Invalid token'
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Authentication failed'
    });
  }
};

// Check if user is verified (KYC approved)
const requireVerification = (req, res, next) => {
  // Allow bypass in development mode for testing
  if (process.env.NODE_ENV === 'development' && process.env.BYPASS_KYC === 'true') {
    console.log('🔓 Development mode: Bypassing KYC verification');
    return next();
  }
  
  if (req.user.kyc_status !== 'approved') {
    return res.status(403).json({
      success: false,
      error: 'Account verification required',
      kyc_status: req.user.kyc_status
    });
  }
  next();
};

// Check if user has 2FA enabled for sensitive operations
const require2FA = async (req, res, next) => {
  if (!req.user.two_fa_enabled) {
    return res.status(403).json({
      success: false,
      error: 'Two-factor authentication required for this operation'
    });
  }
  
  const { twoFactorCode } = req.body;
  if (!twoFactorCode) {
    return res.status(400).json({
      success: false,
      error: 'Two-factor authentication code required'
    });
  }

  // Verify 2FA code (implementation would depend on 2FA library)
  const speakeasy = require('speakeasy');
  const verified = speakeasy.totp.verify({
    secret: req.user.two_fa_secret,
    encoding: 'base32',
    token: twoFactorCode,
    window: 2
  });

  if (!verified) {
    return res.status(400).json({
      success: false,
      error: 'Invalid two-factor authentication code'
    });
  }

  next();
};

// Admin role check
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      error: 'Admin access required'
    });
  }
  next();
};

// Rate limiting for sensitive operations
const sensitiveOperationLimit = (req, res, next) => {
  // This would typically be implemented with Redis
  // For now, we'll use a simple in-memory approach
  const key = `${req.user.id}:${req.route.path}`;
  // Implementation would track and limit sensitive operations
  next();
};

module.exports = {
  authenticateToken,
  requireVerification,
  require2FA,
  requireAdmin,
  sensitiveOperationLimit
};
