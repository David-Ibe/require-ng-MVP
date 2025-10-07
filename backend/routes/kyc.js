const express = require('express');
const router = express.Router();
const kycMiddleware = require('../middleware/kycMiddleware');
const logger = require('../utils/logger');
const knex = require('knex');
const knexfile = require('../knexfile');
const crypto = require('crypto');

const db = knex(knexfile.development);

/**
 * KYC Verification Routes
 * Handles identity verification for wallet users
 */

// Apply authentication to all KYC routes
router.use(kycMiddleware.authenticateToken());

/**
 * GET /api/kyc/status
 * Get current KYC status for authenticated user
 */
router.get('/status', async (req, res) => {
  try {
    const user = await db('users')
      .where('id', req.user.id)
      .select(
        'kyc_status',
        'kyc_level',
        'kyc_verified_at',
        'kyc_submitted_at',
        'kyc_rejection_reason'
      )
      .first();

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: {
        kyc_status: user.kyc_status || 'none',
        kyc_level: user.kyc_level || 'none',
        verified_at: user.kyc_verified_at,
        submitted_at: user.kyc_submitted_at,
        rejection_reason: user.kyc_rejection_reason,
        can_transact: user.kyc_status === 'verified',
        next_step: getNextStep(user.kyc_status, user.kyc_level)
      }
    });
  } catch (error) {
    logger.error('Error fetching KYC status:', error);
    res.status(500).json({
      error: 'Failed to fetch KYC status',
      code: 'KYC_STATUS_ERROR'
    });
  }
});

/**
 * POST /api/kyc/submit
 * Submit KYC documents for verification
 */
router.post('/submit', 
  kycMiddleware.getKYCRateLimit(),
  kycMiddleware.getDocumentUpload().array('documents', 3),
  kycMiddleware.processDocument,
  kycMiddleware.auditKYCAction('KYC_SUBMISSION'),
  async (req, res) => {
    try {
      const { document_type, personal_info: personalInfoString } = req.body;
      const documents = req.processedDocuments;

      // Parse personal_info JSON string
      let personal_info;
      try {
        personal_info = JSON.parse(personalInfoString);
        console.log('Received personal_info:', personal_info);
      } catch (parseError) {
        console.error('Failed to parse personal_info:', personalInfoString);
        return res.status(400).json({
          error: 'Invalid personal_info format',
          code: 'INVALID_PERSONAL_INFO_FORMAT'
        });
      }

      // Validate required fields
      if (!document_type || !personal_info || !documents.length) {
        return res.status(400).json({
          error: 'Missing required fields',
          code: 'MISSING_REQUIRED_FIELDS',
          required: ['document_type', 'personal_info', 'documents']
        });
      }

      // Validate personal info
      const requiredFields = ['first_name', 'last_name', 'date_of_birth', 'address', 'phone'];
      const missingFields = requiredFields.filter(field => !personal_info[field]);
      
      console.log('Validating fields:', {
        requiredFields,
        personal_info,
        missingFields
      });
      
      if (missingFields.length > 0) {
        return res.status(400).json({
          error: 'Incomplete personal information',
          code: 'INCOMPLETE_PERSONAL_INFO',
          missing_fields: missingFields
        });
      }

      // Store documents (in production, use cloud storage)
      const documentPaths = [];
      for (const doc of documents) {
        const path = `kyc/${req.user.id}/${doc.filename}`;
        // In production, upload to AWS S3, Google Cloud Storage, etc.
        documentPaths.push(path);
      }

      // Update user KYC status
      await db('users')
        .where('id', req.user.id)
        .update({
          kyc_status: 'pending',
          kyc_level: document_type === 'passport' ? 'enhanced' : 'basic',
          kyc_submitted_at: new Date(),
          kyc_documents: JSON.stringify(documentPaths),
          kyc_personal_info: JSON.stringify(personal_info),
          updated_at: new Date()
        });

      logger.info(`KYC submission received for user ${req.user.id}`);

      res.json({
        success: true,
        message: 'KYC documents submitted successfully',
        data: {
          submission_id: crypto.randomUUID(),
          status: 'pending',
          estimated_review_time: '1-3 business days',
          documents_submitted: documents.length
        }
      });
    } catch (error) {
      logger.error('Error submitting KYC:', error);
      res.status(500).json({
        error: 'Failed to submit KYC documents',
        code: 'KYC_SUBMISSION_ERROR'
      });
    }
  }
);

/**
 * GET /api/kyc/requirements
 * Get KYC requirements based on transaction limits
 */
router.get('/requirements', (req, res) => {
  const requirements = {
    basic: {
      level: 'basic',
      daily_limit: 1000,
      monthly_limit: 5000,
      required_documents: ['government_id'],
      description: 'Basic verification for small transactions'
    },
    enhanced: {
      level: 'enhanced',
      daily_limit: 10000,
      monthly_limit: 50000,
      required_documents: ['passport', 'proof_of_address'],
      description: 'Enhanced verification for larger transactions'
    },
    full: {
      level: 'full',
      daily_limit: 100000,
      monthly_limit: 1000000,
      required_documents: ['passport', 'proof_of_address', 'bank_statement'],
      description: 'Full verification for high-value transactions'
    }
  };

  res.json({
    success: true,
    data: {
      requirements,
      current_user_limits: req.transactionLimits || requirements.basic
    }
  });
});

/**
 * POST /api/kyc/resubmit
 * Resubmit KYC documents after rejection
 */
router.post('/resubmit',
  kycMiddleware.getKYCRateLimit(),
  kycMiddleware.getDocumentUpload().array('documents', 3),
  kycMiddleware.processDocument,
  kycMiddleware.auditKYCAction('KYC_RESUBMISSION'),
  async (req, res) => {
    try {
      // Check if user can resubmit
      const user = await db('users')
        .where('id', req.user.id)
        .select('kyc_status', 'kyc_rejection_reason')
        .first();

      if (user.kyc_status !== 'rejected') {
        return res.status(400).json({
          error: 'Cannot resubmit - KYC is not in rejected status',
          code: 'INVALID_RESUBMISSION_STATUS',
          current_status: user.kyc_status
        });
      }

      // Process resubmission (similar to initial submission)
      const { document_type, personal_info } = req.body;
      const documents = req.processedDocuments;

      // Update user status
      await db('users')
        .where('id', req.user.id)
        .update({
          kyc_status: 'pending',
          kyc_submitted_at: new Date(),
          kyc_rejection_reason: null,
          updated_at: new Date()
        });

      res.json({
        success: true,
        message: 'KYC documents resubmitted successfully',
        data: {
          submission_id: crypto.randomUUID(),
          status: 'pending',
          previous_rejection_reason: user.kyc_rejection_reason
        }
      });
    } catch (error) {
      logger.error('Error resubmitting KYC:', error);
      res.status(500).json({
        error: 'Failed to resubmit KYC documents',
        code: 'KYC_RESUBMISSION_ERROR'
      });
    }
  }
);

/**
 * Helper function to determine next step for user
 */
function getNextStep(status, level) {
  switch (status) {
    case 'none':
      return {
        action: 'start_verification',
        message: 'Complete your identity verification',
        url: '/kyc/verify'
      };
    case 'pending':
      return {
        action: 'wait_for_review',
        message: 'Your documents are being reviewed',
        url: '/kyc/status'
      };
    case 'rejected':
      return {
        action: 'resubmit_documents',
        message: 'Please resubmit your documents',
        url: '/kyc/resubmit'
      };
    case 'verified':
      return {
        action: 'complete',
        message: 'Verification complete - you can now transact',
        url: '/dashboard'
      };
    default:
      return {
        action: 'contact_support',
        message: 'Please contact support',
        url: '/support'
      };
  }
}

module.exports = router;
