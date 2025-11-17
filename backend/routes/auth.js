const express = require('express');
const { body, validationResult } = require('express-validator');
const { supabaseAdmin } = require('../config/supabase');
const InputSanitizationService = require('../services/inputSanitizationService');
const ErrorHandlingService = require('../services/errorHandlingService');
const SecureLoggingService = require('../services/secureLoggingService');

const router = express.Router();

// Initialize services
const inputSanitizer = new InputSanitizationService();
const errorHandler = new ErrorHandlingService();
const secureLogger = new SecureLoggingService();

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
    // Check if Supabase is configured
    if (!supabaseAdmin) {
      return res.status(503).json({
        success: false,
        message: 'Database not configured. Please set up Supabase to enable authentication.'
      });
    }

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

    // Create user with Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: false, // Set to true to skip email verification in dev
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        phone_number: phone
      }
    });

    if (authError) {
      secureLogger.error('Supabase auth registration error:', authError);
      
      // Handle specific errors with user-friendly messages
      let errorMessage = 'Registration failed';
      
      if (authError.message.includes('already registered') || 
          authError.message.includes('User already registered') ||
          authError.message.includes('duplicate')) {
        errorMessage = 'An account with this email already exists. Try logging in instead.';
      } else if (authError.message.includes('Invalid email')) {
        errorMessage = 'Please provide a valid email address';
      } else if (authError.message.includes('Password')) {
        errorMessage = 'Password must be at least 6 characters';
      } else if (authError.message) {
        errorMessage = authError.message;
      }
      
      return res.status(400).json({ 
        success: false, 
        message: errorMessage
      });
    }

    const userId = authData.user.id;

    // Wait a moment for trigger to complete (trigger creates users, user_profiles, user_kyc, user_notification_preferences)
    await new Promise(resolve => setTimeout(resolve, 200));

    // Get or create user record
    let { data: user, error: dbError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    // If user doesn't exist, create manually (fallback if trigger didn't fire)
    if (dbError || !user) {
      secureLogger.warn('User record not created by trigger, creating manually...');
      const { data: newUser, error: insertError } = await supabaseAdmin
        .from('users')
        .insert({
          id: userId,
          email,
          status: 'active',
          email_verified: false,
          phone_verified: false,
          two_fa_enabled: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (insertError) {
        secureLogger.error('Failed to create user record:', insertError);
        await supabaseAdmin.auth.admin.deleteUser(userId);
        return res.status(500).json({ 
          success: false, 
          message: 'Failed to create user account. Please try again.' 
        });
      }
      user = newUser;
    }

    // Get or create user profile
    let { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    if (!profile) {
      const { data: newProfile } = await supabaseAdmin
        .from('user_profiles')
        .insert({
          user_id: userId,
          first_name: firstName,
          last_name: lastName,
          phone_number: phone || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      profile = newProfile;
    }

    // Get or create user KYC status
    let { data: kyc } = await supabaseAdmin
      .from('user_kyc')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    if (!kyc) {
      const { data: newKyc } = await supabaseAdmin
        .from('user_kyc')
        .insert({
          user_id: userId,
          kyc_status: 'unverified',
          kyc_level: 'none',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      kyc = newKyc;
    }

    // Create default wallets for new user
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
      const walletsToInsert = defaultWallets.map((walletConfig, i) => ({
        user_id: userId,
        wallet_type: walletConfig.wallet_type,
        currency: walletConfig.currency,
        available_balance: walletConfig.available_balance,
        pending_balance: 0,
        total_balance: walletConfig.available_balance,
        status: 'active',
        is_primary: i === 0,
        is_permanent: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));

      const { error: walletError } = await supabaseAdmin
        .from('wallets')
        .insert(walletsToInsert);

      if (walletError) {
        secureLogger.error('Failed to create default wallets:', walletError);
      } else {
        secureLogger.info(`Created ${defaultWallets.length} default wallets for new user ${userId}`);
      }
    } catch (walletError) {
      secureLogger.error('Failed to create default wallets for new user:', walletError);
      // Continue with registration even if wallet creation fails
    }

    // Generate session token
    const { data: sessionData, error: sessionError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: email
    });

    // Sign in the user to get a session
    const { data: signInData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password
    });

    let token = null;
    if (signInData?.session) {
      token = signInData.session.access_token;
    }

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: profile?.first_name || '',
        lastName: profile?.last_name || '',
        phone: profile?.phone_number || '',
        isVerified: user.email_verified,
        kycStatus: kyc?.kyc_status || 'unverified',
        kycLevel: kyc?.kyc_level || 'none',
        createdAt: user.created_at
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error during registration',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    // Check if Supabase is configured
    if (!supabaseAdmin) {
      return res.status(503).json({
        success: false,
        message: 'Database not configured. Please set up Supabase to enable authentication.'
      });
    }

    const { email, password } = req.body;

    // Basic validation
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email and password are required' 
      });
    }

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password
    });

    if (authError) {
      secureLogger.error('Supabase auth login error:', authError);
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    if (!authData.user || !authData.session) {
      return res.status(401).json({ 
        success: false, 
        message: 'Login failed' 
      });
    }

    const userId = authData.user.id;
    const token = authData.session.access_token;

    // Get user data from database
    const { data: user, error: dbError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (dbError || !user) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(401).json({ 
        success: false, 
        message: 'Account is not active' 
      });
    }

    // Update last login
    await supabaseAdmin
      .from('users')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', userId);

    // Return user data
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

    // Verify token with Supabase
    const { data: { user: authUser }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !authUser) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid token' 
      });
    }

    // Get user data from database
    const { data: user, error: dbError } = await supabaseAdmin
      .from('users')
      .select('id, email, first_name, last_name, phone_number, kyc_status, kyc_level, status, email_verified, phone_verified, created_at')
      .eq('id', authUser.id)
      .single();

    if (dbError || !user) {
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
        kycStatus: user.kyc_status,
        kycLevel: user.kyc_level,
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

// Logout user
router.post('/logout', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (token) {
      // Sign out from Supabase
      await supabaseAdmin.auth.signOut(token);
    }

    res.json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Logout failed' 
    });
  }
});

module.exports = router;
