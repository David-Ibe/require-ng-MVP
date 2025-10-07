/**
 * KYC Middleware Usage Examples
 * Demonstrates how to implement KYC verification in wallet routes
 */

const express = require('express');
const router = express.Router();
const kycMiddleware = require('../middleware/kycMiddleware');

// Example 1: Basic KYC requirement for wallet operations
router.get('/wallets', 
  kycMiddleware.authenticateToken(),           // User must be logged in
  kycMiddleware.requireKYC('basic'),          // Requires basic KYC
  kycMiddleware.bypassKYC(),                  // Bypass for development
  async (req, res) => {
    // This route requires basic KYC verification
    res.json({ message: 'User has basic KYC - can view wallets' });
  }
);

// Example 2: Enhanced KYC for higher transaction limits
router.post('/send-crypto',
  kycMiddleware.authenticateToken(),
  kycMiddleware.requireKYC('enhanced'),       // Requires enhanced KYC
  kycMiddleware.enforceTransactionLimits(),   // Apply transaction limits
  kycMiddleware.bypassKYC(),
  async (req, res) => {
    // This route requires enhanced KYC for larger transactions
    const { amount, to } = req.body;
    const limits = req.transactionLimits;
    
    if (amount > limits.daily_limit) {
      return res.status(400).json({
        error: 'Transaction exceeds daily limit',
        limit: limits.daily_limit,
        required_kyc_level: 'enhanced'
      });
    }
    
    res.json({ 
      message: 'Transaction processed',
      limits_used: `${amount}/${limits.daily_limit}`
    });
  }
);

// Example 3: Full KYC for high-value operations
router.post('/large-transfer',
  kycMiddleware.authenticateToken(),
  kycMiddleware.requireKYC('full'),           // Requires full KYC
  kycMiddleware.enforceTransactionLimits(),
  kycMiddleware.bypassKYC(),
  async (req, res) => {
    // This route requires full KYC for very large transactions
    res.json({ message: 'Large transfer processed with full KYC' });
  }
);

// Example 4: KYC status check endpoint
router.get('/kyc-status',
  kycMiddleware.authenticateToken(),
  async (req, res) => {
    // Return user's current KYC status and requirements
    res.json({
      user_id: req.user.id,
      kyc_status: req.user.kyc_status || 'none',
      kyc_level: req.user.kyc_level || 'none',
      can_transact: req.user.kyc_status === 'verified',
      next_step: getNextKYCStep(req.user.kyc_status)
    });
  }
);

// Example 5: Rate-limited KYC submission
router.post('/submit-kyc',
  kycMiddleware.authenticateToken(),
  kycMiddleware.getKYCRateLimit(),            // Rate limit KYC submissions
  kycMiddleware.getDocumentUpload().array('documents', 3),
  kycMiddleware.processDocument,
  kycMiddleware.auditKYCAction('KYC_SUBMISSION'),
  async (req, res) => {
    // Process KYC document submission
    res.json({ message: 'KYC documents submitted successfully' });
  }
);

/**
 * Recommended Middleware Stack for Different Operations:
 * 
 * 1. WALLET VIEWING:
 *    - authenticateToken()
 *    - requireKYC('basic')
 *    - bypassKYC() [for development]
 * 
 * 2. SMALL TRANSACTIONS (< $1,000):
 *    - authenticateToken()
 *    - requireKYC('basic')
 *    - enforceTransactionLimits()
 *    - bypassKYC() [for development]
 * 
 * 3. MEDIUM TRANSACTIONS ($1,000 - $10,000):
 *    - authenticateToken()
 *    - requireKYC('enhanced')
 *    - enforceTransactionLimits()
 *    - bypassKYC() [for development]
 * 
 * 4. LARGE TRANSACTIONS (> $10,000):
 *    - authenticateToken()
 *    - requireKYC('full')
 *    - enforceTransactionLimits()
 *    - bypassKYC() [for development]
 * 
 * 5. KYC DOCUMENT SUBMISSION:
 *    - authenticateToken()
 *    - getKYCRateLimit()
 *    - getDocumentUpload()
 *    - processDocument
 *    - auditKYCAction()
 */

function getNextKYCStep(status) {
  const steps = {
    'none': 'Complete basic verification',
    'pending': 'Wait for document review',
    'rejected': 'Resubmit documents',
    'verified': 'Verification complete'
  };
  return steps[status] || 'Contact support';
}

module.exports = router;
