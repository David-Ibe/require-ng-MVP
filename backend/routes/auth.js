const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { db: knex } = require('../config/database');
const InputSanitizationService = require('../services/inputSanitizationService');
const ErrorHandlingService = require('../services/errorHandlingService');
const SecureLoggingService = require('../services/secureLoggingService');
const WalletService = require('../services/walletService');

const router = express.Router();

// Initialize services
const inputSanitizer = new InputSanitizationService();
const errorHandler = new ErrorHandlingService();
const secureLogger = new SecureLoggingService();
const walletService = new WalletService();

// Validation middleware
const validateRegistration = [
  body('email').isEmail().withMessage('Please provide a valid email address'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('firstName').trim().isLength({ min: 2 }).withMessage('First name must be at least 2 characters long'),
  body('lastName').trim().isLength({ min: 2 }).withMessage('Last name must be at least 2 characters long'),
  body('phone').optional().isString().withMessage('Phone number must be a string')
];

const validateLogin = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
];

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body;

    // Basic validation
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email, password, first name, and last name are required' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters long' 
      });
    }

    // Check if user already exists
    const existingUser = await knex('users').where('email', email).first();
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'User with this email already exists' 
      });
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const [userId] = await knex('users').insert({
      email,
      password_hash: passwordHash,
      first_name: firstName,
      last_name: lastName,
      phone_number: phone,
      kyc_status: 'unverified', // New users start as unverified
      kyc_level: 'none',
      status: 'active',
      email_verified: false,
      phone_verified: false
    }).returning('id');

    // Generate JWT token
    const token = jwt.sign(
      { id: userId.id, email },
      process.env.JWT_SECRET || 'kymoby85$',
      { expiresIn: '24h' }
    );

    // Create default wallets automatically for new user
    const defaultWallets = [
      { currency: 'NGN', wallet_type: 'naira', available_balance: 0 },
      { currency: 'USDT', wallet_type: 'crypto', available_balance: 0 },
      { currency: 'BTC', wallet_type: 'crypto', available_balance: 0 },
      { currency: 'ETH', wallet_type: 'crypto', available_balance: 0 },
      { currency: 'BNB', wallet_type: 'crypto', available_balance: 0 },
      { currency: 'ADA', wallet_type: 'crypto', available_balance: 0 },
      { currency: 'SOL', wallet_type: 'crypto', available_balance: 0 },
      { currency: 'DOT', wallet_type: 'crypto', available_balance: 0 }
    ];

    try {
      for (let i = 0; i < defaultWallets.length; i++) {
        const walletConfig = defaultWallets[i];
        await knex('wallets').insert({
          user_id: userId.id,
          wallet_type: walletConfig.wallet_type,
          currency: walletConfig.currency,
          available_balance: walletConfig.available_balance,
          pending_balance: 0,
          total_balance: walletConfig.available_balance,
          status: 'active',
          is_primary: i === 0, // First wallet (NGN) is primary
          created_at: new Date(),
          updated_at: new Date()
        });
      }
      secureLogger.info(`Created ${defaultWallets.length} default wallets for new user ${userId.id}`);
    } catch (walletError) {
      secureLogger.error('Failed to create default wallets for new user:', walletError);
      // Continue with registration even if wallet creation fails
    }

    // Return user data (without password)
    const user = await knex('users')
      .select('id', 'email', 'first_name', 'last_name', 'phone_number', 'kyc_status', 'status', 'email_verified', 'phone_verified', 'created_at')
      .where('id', userId.id)
      .first();

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone_number,
        isVerified: user.email_verified,
        kycStatus: user.kyc_status,
        kycLevel: user.kyc_level,
        createdAt: user.created_at
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error during registration' 
    });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Basic validation
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email and password are required' 
      });
    }

    // Find user by email
    const user = await knex('users').where('email', email).first();
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(401).json({ 
        success: false, 
        message: 'Account is not active' 
      });
    }

    // Verify password
    // Handle both hashed and plain text passwords (for test users)
    let isValidPassword = false;
    if (user.password_hash.startsWith('$2a$')) {
      // Properly hashed password
      isValidPassword = await bcrypt.compare(password, user.password_hash);
    } else {
      // Plain text password (for test users)
      isValidPassword = password === user.password_hash;
    }
    
    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    // Update last login
    await knex('users')
      .where('id', user.id)
      .update({ last_login_at: new Date() });

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || 'kymoby85$',
      { expiresIn: '24h' }
    );

    // Return user data (without password)
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone_number,
        isVerified: user.email_verified,
        kycStatus: user.kyc_status,
        kycLevel: user.kyc_level,
        createdAt: user.created_at
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error during login' 
    });
  }
});

// Get current user profile
router.get('/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'No token provided' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'kymoby85$');
    const user = await knex('users')
      .select('id', 'email', 'first_name', 'last_name', 'phone_number', 'kyc_status', 'status', 'email_verified', 'phone_verified', 'created_at')
      .where('id', decoded.id)
      .first();

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone_number,
        isVerified: user.email_verified,
        createdAt: user.created_at
      }
    });

  } catch (error) {
    console.error('Profile error:', error);
    res.status(401).json({ 
      success: false, 
      message: 'Invalid token' 
    });
  }
});

module.exports = router;
