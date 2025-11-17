const { supabaseAdmin } = require('../config/supabase');
const logger = require('../utils/logger');

// Verify Supabase JWT token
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

    // Verify the token with Supabase
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token - user not found'
      });
    }

    // Get user data from database
    const { data: userData, error: dbError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (dbError || !userData) {
      return res.status(401).json({
        success: false,
        error: 'User not found in database'
      });
    }

    if (userData.status !== 'active') {
      return res.status(401).json({
        success: false,
        error: 'Account suspended or deactivated'
      });
    }

    // Attach user to request
    req.user = userData;
    req.authUser = user; // Supabase auth user object
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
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

  // Verify 2FA code with Supabase Auth MFA
  try {
    const { data, error } = await supabaseAdmin.auth.mfa.verify({
      factorId: req.user.two_fa_factor_id,
      challengeId: req.user.two_fa_challenge_id,
      code: twoFactorCode
    });

    if (error || !data) {
      return res.status(400).json({
        success: false,
        error: 'Invalid two-factor authentication code'
      });
    }

    next();
  } catch (error) {
    logger.error('2FA verification error:', error);
    return res.status(500).json({
      success: false,
      error: 'Two-factor authentication failed'
    });
  }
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
